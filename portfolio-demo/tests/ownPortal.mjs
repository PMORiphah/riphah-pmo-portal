// The demo's tables with one of the lists of tests/files/ brought in, the way the import window does it, in Node without a browser.
// Used by the part of tests/assistant.mjs that asks about own lists. One process holds one list at a time: call bring() again for the next.
import fs from "node:fs";
import { createRequire } from "node:module";
// what the demo's store expects of a browser
globalThis.addEventListener ??= () => {}; globalThis.dispatchEvent ??= () => true; globalThis.document ??= { hidden: false, addEventListener() {} };
{ const kept = new Map(), box = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k), clear: () => kept.clear() }; for (const k of ["localStorage", "sessionStorage"]) Object.defineProperty(globalThis, k, { value: box, configurable: true }); }

const HERE = new URL("../", import.meta.url), need = createRequire(import.meta.url), at = (f) => import(new URL(f, HERE));
const XLSX = need("xlsx"), app = fs.readFileSync(new URL("../src/App.jsx", HERE), "utf8");
/** The portal's own template headings, read from its source. */
const cut = (from, to) => app.slice(app.indexOf(from), app.indexOf(to, app.indexOf(from)) + to.length);
const { EXCEL_COLS, EXCEL_COL_LOOKUP } = new Function(`${cut("const EXCEL_COLS = {", "\n};")}\n${cut("const EXCEL_COL_LOOKUP = (() => {", "\n})();")}\nreturn { EXCEL_COLS, EXCEL_COL_LOOKUP };`)();
const months = (a, b) => { const x = new Date(a), y = new Date(b); return Math.max(0, (y.getFullYear() - x.getFullYear()) * 12 + y.getMonth() - x.getMonth() + (y.getDate() >= x.getDate() ? 0 : -1)); };

/** brand: { currency }; use: what the visitor chose in the window, { heading: field }. → { tables, read, plan } */
export async function bring(file, { currency = "USD", today = "2026-10-15", use } = {}) {
  const { tables } = await at("src/demoStore.js"), seed = JSON.parse(fs.readFileSync(new URL("data/seed.json", HERE), "utf8")).tables;
  for (const t of Object.keys(tables)) delete tables[t];
  Object.assign(tables, structuredClone(seed));
  const { CURRENCIES } = await at("src/demoWords.js"), { columnReader } = await at("src/live/columns.js"), { readList } = await at("src/live/readFile.js"), { planImport } = await at("src/live/planImport.js"), { saveImport } = await at("src/live/saveImport.js"), { isSample } = await at("src/live/ownData.js"), { CHOICES } = await at("src/live/projectValues.js"), { MONEY_FIELDS } = await at("src/live/vocabulary.js"), rate = CURRENCIES[currency].rate;
  const columns = columnReader({ portalColumns: EXCEL_COLS, portalNames: EXCEL_COL_LOOKUP, currency }), read = readList(fs.readFileSync(new URL(`tests/files/${file}`, HERE)), { XLSX, columns, currency, rates: CURRENCIES, ...(use && { use }) });
  if (read.error) throw new Error(`${file}: ${read.error}`);
  const lookups = Object.fromEntries(CHOICES.map(([t]) => [t, structuredClone(tables[t])]));
  const plan = planImport(read, { projects: tables.projects, managers: tables.user_profiles.filter((u) => u.role === "project_manager"), assignments: tables.project_assignments, lookups }, { isSample, today, stageLabel: (s) => s, months, setByHand: () => true });
  /** Only what saveImport asks of the database. */
  const supa = async (path, { method = "GET", body } = {}) => {
    const t = path.replace("/rest/v1/", "").split("?")[0];
    if (method === "GET") return tables[t];
    if (method === "DELETE") return null;
    const rows = [].concat(JSON.parse(body)).map((r) => ({ ...(r.id ? {} : { id: crypto.randomUUID() }), created_at: new Date().toISOString(), ...r })), by = new Map(tables[t].map((r) => [r.id, r]));
    for (const r of rows) { if (t === "projects") for (const f of MONEY_FIELDS) if (r[f]) r[f] = r[f] * rate;                    // the database keeps the sample's currency, the portal shows the visitor's
      if (t === "projects" && r.campus_id) r.campus = tables.campuses.find((c) => c.id === r.campus_id)?.name || null; by.set(r.id, { ...by.get(r.id), ...r }); }
    tables[t] = [...by.values()];
    return rows;
  };
  const me = tables.user_profiles.find((u) => u.role === "pmo");
  await saveImport(plan, { supa, session: { access_token: "", user_id: me.id, full_name: me.full_name, role: "pmo" }, lookups, fileName: file.split("/").pop(), keepOthers: false, onStep() {} });
  return { tables, read, plan };
}
