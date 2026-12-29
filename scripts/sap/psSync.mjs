// The way of a PS reading on this machine: a made-up PS page → what the extension takes out of it (tools/ps-sync/extension/sites.js) →
// the real ps-intake → whatever answers the database calls. Only the file store and the transport are stood in for.
// The page is read by the function's own page.ts, which needs Deno 2 for its HTML parser:  DENO=<path to deno>   (or deno on the PATH;
// without an installation: npm i --prefix <folder> deno@2, then <folder>/node_modules/.bin/deno). The browser itself: tools/ps-sync/tests.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { ROOT } from "./localDb.mjs";

const KEY = "sample-key-".padEnd(40, "x"), CRON = "sample-cron-secret-of-the-tests";
const full = (v) => (typeof v === "string" ? v : Number(v).toLocaleString("en", { maximumFractionDigits: 2 }));
const esc = (v) => String(v ?? "—").replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** The PS report page as PS sends it, showing the given sap_projects and sap_breakdowns rows: amounts in full, a dash where there is
 *  nothing. A value given as text is shown as it is ("1.3M"). */
export function psPage({ sap_projects: rows, sap_breakdowns: tables = [] }, { date = "27 Dec 2026", mode = "Cached", noTables = false } = {}) {
  const tr = (cells, tag = "td") => `<tr>${cells.map((c) => `<${tag}>${esc(c)}</${tag}>`).join("")}</tr>`;
  const cols = ["#", "Project ID", "Description", "Launch Year", "Budget Year", "Total Budget", "Released", "Commitment", "Expenditure", "Available", "Planned Qty", "Actual Qty", "Utilization %", "Status"];
  const body = rows.map((s, i) => tr([i + 1, s.sap_id, s.description, s.launch_year ?? "", s.budget_year ?? "", ...["total_budget", "released", "commitment", "expenditure", "available_budget"].map((k) => full(s[k])), s.planned_qty, s.actual_qty, s.utilization_display, s.status ?? ""]));
  const money = /BUDGET|RELEASED$|COMMITMENT|EXPENDITURE|AVAILABLE/, cell = (b) => (v, k) => (money.test(b.columns[k]) && /^\d+$/.test(v) ? full(Number(v)) : v);
  const table = (b) => `<table>${tr(["#", ...b.columns], "th")}${b.rows.map((r, i) => tr([i + 1, ...r.map(cell(b))])).join("")}</table>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>PS</title></head><body><script>var t = "SECRET";</script><span class="ps-alert-note">Based on all ${rows.length} projects in the portfolio</span>
    <span class="ps-factive">${date}</span><span class="ps-factive">${mode} · Clear</span><table id="psDetailTable"><thead>${tr(cols, "th")}</thead><tbody>${body.join("\n")}</tbody></table>
    ${noTables ? "" : ["category", "plant", "year", "pivots"].map((v) => `<div id="psTab-${v}">${tables.filter((b) => b.view === v).map(table).join("")}</div>`).join("")}</body></html>`;
}

const sites = vm.createContext({ URL }); vm.runInContext(readFileSync(join(ROOT, "tools/ps-sync/extension/sites.js"), "utf8"), sites);
/** What leaves the browser of a page: the extension's own cleaning. */
export const bare = (html) => { const s = sites.bare(html); if (/SECRET/.test(s)) throw Error("a script left the browser"); return s; };
const read = (html) => JSON.parse(execFileSync(process.env.DENO || "deno", ["run", "--no-lock", "--node-modules-dir=none", "--allow-env", "--allow-read", join(ROOT, "scripts/sap/readPage.ts")], { input: JSON.stringify([html]), stdio: ["pipe", "pipe", "ignore"], maxBuffer: 1e8 }))[0];

/** The report as the real reader makes it of a PS page that shows the invented tables; and snap(id, day in December, projects, tables),
 *  the value ps-intake makes of it for sap_ingest. tables null = a sender without them. */
export async function report(T) {
  const { projects, breakdowns: tables, error } = read(bare(psPage(T))); if (error) throw Error(error);
  const snap = (id, day, list = projects, bd = tables) => ({ id, captured_at: `2026-12-${day}T07:20:00Z`, report_date: `${day} Dec 2026`, report_mode: "cached", projects: list, ...(bd ? { breakdowns: bd } : {}) });
  return { projects, tables, snap };
}

/** The real ps-intake. rpc(name, args) answers its database calls: a value, or it throws. press(page) is one reading by the extension;
 *  kept(id) is a report as it lies in the store, by default the latest. */
export async function intake(rpc) {
  const store = new Map(), vars = { PS_INTAKE_KEY: KEY, CRON_SECRET: CRON, SUPABASE_URL: "https://db.example", SUPABASE_SERVICE_ROLE_KEY: "sample", R2_ACCOUNT_ID: "a", R2_BUCKET: "b" };
  const R2 = class { async fetch(u, o) { if (o?.method === "PUT") { store.set(u, Buffer.from(o.body)); return new Response(""); } return store.has(u) ? new Response(store.get(u)) : new Response("", { status: 404 }); } };
  const answer = async (u, o) => { if (String(u).includes("/rest/v1/epdd_state?key=eq.intake_keys")) return new Response("[]");   // no copy of the extension brings its own key here
    const name = /^https:\/\/db\.example\/rest\/v1\/rpc\/(\w+)$/.exec(String(u))?.[1]; if (!name) throw Error(`Outside address: ${u}`);
    try { const v = await rpc(name, JSON.parse(o.body)); return new Response(v == null || v === "" ? "" : JSON.stringify(v)); } catch (e) { return new Response(JSON.stringify({ message: e.message }), { status: 400 }); } };
  // page.ts runs in Deno (read, above); everything else of the function runs here.
  const elsewhere = { name: "page in Deno", setup(b) { b.onResolve({ filter: /^\.\/page\.ts$/ }, () => ({ path: "page", namespace: "deno" })); b.onLoad({ filter: /.*/, namespace: "deno" }, () => ({ contents: "export const readPage = (html) => READ(html);" })); } };
  const built = await createRequire(join(ROOT, "package.json"))("esbuild").build({ entryPoints: [join(ROOT, "supabase/functions/ps-intake/index.ts")], bundle: true, write: false, format: "esm", external: ["npm:*"], logLevel: "error", plugins: [elsewhere] }), code = built.outputFiles[0].text;
  let serve; const own = code.replace(/^import \{ AwsClient \} from "npm:[^"]+";$/m, ""); if (own === code) throw Error("ps-intake no longer imports AwsClient the way this test expects");
  const quiet = { ...console, error: () => {} };               // a refused layout is part of the tests
  const READ = (html) => { const r = read(html); if (r.error) throw Error(r.error); return r; };
  new Function("AwsClient", "Deno", "fetch", "console", "READ", own)(R2, { env: { get: (n) => vars[n] }, serve: (f) => { serve = f; } }, answer, quiet, READ);
  const call = async (path = "", init = {}, inside = false) => {
    const headers = { "content-type": "application/json", ...(inside ? { "x-cron-secret": CRON } : { "x-ps-key": KEY }), ...init.headers };
    const r = await serve(new Request(`https://in.example/ps-intake${path}`, { ...init, headers })); return { status: r.status, ...(await r.json()) };
  };
  const at = (p) => JSON.parse(store.get(`https://a.r2.cloudflarestorage.com/b/ps-intake/${p}`) ?? "[]"), index = () => at("index.json"), latest = () => index().find((x) => x.schema === "ps-table.v2").id;
  const press = (html) => call("", { method: "POST", body: JSON.stringify({ schema_version: "ps-page.v2", extension: "2.0.0", html: bare(html) }) });
  return { serve, call, press, store, index, latest, kept: (id = latest()) => at(index().find((x) => x.id === id).path) };
}
