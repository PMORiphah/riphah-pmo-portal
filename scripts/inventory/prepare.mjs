// The weekly inventory update: SAP's ME2J export → a sheet the portal can import, and a report of what would change.
// Nothing is written to the portal. Keep the input and the results out of this repository: it is public.
//
//   node scripts/inventory/prepare.mjs --facts facts.json --out <folder> --name ME2J_<date> [--map <network>=<project ID>,...] export.xlsx [more.xlsx]
//
// What SAP's export lacks is added here: the project ID of a line (from its network, as far as the portal knows it),
// the total (order quantity × net price ÷ price unit) and the project's name. A network the portal does not know is matched
// to the one project whose purchases in SAP add up to the same amount; check those against SAP's network list (--map).
// Reading and comparing are done by the portal's own src/inventoryImport.js, so the numbers are those of its Import window.
//
// facts.json is the answer to this query, run read-only:
//   select json_build_object(
//     'live', (select json_agg(to_jsonb(i) - 'raw' order by po_number, po_item) from inventory_items i),
//     'projects', (select json_agg(json_build_array(id, code)) from projects),
//     'past', (select json_agg(json_build_array(id, code)) from past_projects),
//     'sap', (select json_agg(json_build_array(sap_id, description, released, commitment, expenditure) order by sap_id) from sap_projects where sap_id ~ '^(IT|RU)\.2[67]'),
//     'settings', (select json_object_agg(key, value) from settings where key in ('inventory_asset_classes', 'inventory_profit_centres')));
//
// Results: <name>.xlsx (for the Import window), plan.json (rows to add, to update, to mark), report.json (also printed).
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), XLSX = createRequire(REPO + "/package.json")("xlsx");
const argv = process.argv.slice(2), opt = (n) => { const i = argv.indexOf(n); return i < 0 ? null : argv.splice(i, 2)[1]; };
const F = JSON.parse(fs.readFileSync(opt("--facts"), "utf8")), out = opt("--out"), name = opt("--name"), given = Object.fromEntries((opt("--map") || "").split(",").filter(Boolean).map((x) => x.split("=")));
if (!out || !name || !argv.length) { console.error("usage: see the top of this file"); process.exit(1); }
fs.mkdirSync(out, { recursive: true });

// the page's own modules are ES modules in a package that is not marked as one: read them from copies named .mjs
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "inv-")), own = async (f) => { const t = path.join(tmp, path.basename(f, ".js") + ".mjs"); fs.copyFileSync(path.join(REPO, "src", f), t); return import(pathToFileURL(t)); };
const { readMe2j, planImport, normCode, COMPARE } = await own("inventoryImport.js"), { makeClassifier } = await own("inventoryClass.js"); fs.rmSync(tmp, { recursive: true });

const clean = (v) => String(v ?? "").replace(/\s+/g, " ").trim(), key = (v) => clean(v).toLowerCase(), cents = (n) => Math.round(n * 100) / 100;
const network = (v) => String(v ?? "").replace(/\s+/g, "").replace(/^0+/, ""), ID = /^[A-Z]{2,}\.\d{6}-\d+$/, item = (r) => r.po_number + "/" + r.po_item;
const num = (v) => (v == null ? null : Number(v)), live = F.live.map((r) => ({ ...r, ...Object.fromEntries(["qty", "net_price", "total", "open_qty", "open_value", "to_invoice_qty", "to_invoice_value"].map((k) => [k, num(r[k])])) }));
const sap = new Map(F.sap.map(([id, title, released, ordered, spent]) => [id, { id, title, released: +released || 0, bought: (+ordered || 0) + (+spent || 0) }]));
const nameOf = new Map(live.map((r) => [r.sap_project_code, r.sap_project_name])), projectOf = new Map(live.map((r) => [network(r.sap_network), r.sap_project_code])), notes = [];

// 1. every row of every file, under one common heading row
const rows = [], heads = [];
for (const f of argv) {
  const wb = XLSX.read(fs.readFileSync(f), { type: "buffer" }), all = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: null, blankrows: false });
  const at = all.slice(0, 10).findIndex((r) => r.some((c) => key(c) === "purchasing document") && r.some((c) => key(c) === "short text"));
  if (at < 0) { console.error("This is not an ME2J list: " + f); process.exit(1); }
  const stop = all[at].findIndex((c, i) => i > 0 && !clean(c)), H = all[at].slice(0, stop < 0 ? all[at].length : stop).map(clean), seen = {};
  const names = H.map((h) => { seen[h] = (seen[h] || 0) + 1; return seen[h] > 1 ? `${h} (${seen[h]})` : h; }); names.forEach((n) => heads.includes(n) || heads.push(n));
  for (const r of all.slice(at + 1)) { const o = Object.fromEntries(names.map((n, i) => [n, r[i] ?? null])); if (clean(get(o, "purchasing document"))) rows.push(o); }
  notes.push(`${path.basename(f)}: ${all.length - at - 1} rows, ${H.length} columns`);
}
function get(o, k) { const n = Object.keys(o).find((x) => key(x) === k); return n === undefined ? null : o[n]; }

// 2. the project of each line, and its total
const wbs = heads.filter((h) => /^wbs element( \(\d+\))?$/i.test(h)), netCol = heads.find((h) => key(h) === "network"), typeOf = (o) => clean(get(o, "purchasing doc. type"));
const total = (o) => cents((+get(o, "order quantity") || 0) * (+get(o, "net price") || 0) / (+get(o, "price unit") || 1)), unknown = new Map();
for (const o of rows) {
  const n = network(o[netCol]), written = wbs.map((k) => normCode(o[k])).find((c) => ID.test(c)) || null, known = projectOf.get(n);
  o.net = n; o.project = written || given[n] || known || null;
  if (written && known && written !== known) notes.push(`CONFLICT: network ${n} is ${known} in the portal and ${written} in the sheet (order ${get(o, "purchasing document")})`);
  if (known) continue;
  const g = unknown.get(n) || { network: n, lines: 0, deleted: 0, total: 0, plants: new Set(), texts: new Set(), in_sheet: new Set() }; unknown.set(n, g); if (written) g.in_sheet.add(written);
  if (clean(get(o, "deletion indicator")) === "L") g.deleted++; else { g.lines++; g.total += total(o); g.texts.add(clean(get(o, "short text"))); g.plants.add(clean(get(o, "plant")) + "/" + clean(get(o, "storage location"))); }
}
const free = [...sap.values()].filter((s) => ![...projectOf.values()].includes(s.id)), networks_new = [...unknown.values()].map((g) => {
  const best = free.map((s) => ({ s, off: Math.abs(s.bought - g.total) })).sort((a, b) => a.off - b.off)[0], sure = best && g.total > 0 && best.off <= Math.max(3, 0.0005 * g.total), written = [...g.in_sheet].join(", ");
  if (!written && !given[g.network] && sure) rows.forEach((o) => { if (o.net === g.network && !o.project) o.project = best.s.id; });
  return { network: g.network, lines: g.lines, deleted: g.deleted, total: cents(g.total), plants: [...g.plants].join(", "), texts: [...g.texts].slice(0, 6).join(" | "), project: written || given[g.network] || (sure ? best.s.id : null), from: written ? "the sheet" : given[g.network] ? "--map" : sure ? "equal amount in SAP" : "NOT KNOWN", nearest: best ? `${best.s.id} ${best.s.title} (differs by ${Math.round(best.off)})` : null };
});

// 3. the sheet as the Import window wants it, read back exactly as the window reads it
const W = wbs[0] || "WBS Element", cols = [...heads.filter((h) => !["total", "project name"].includes(key(h)) && h !== W && h !== netCol), W, "Project Name", "Total", netCol];
const cell = (o, c) => (c === W ? o.project : c === "Total" ? total(o) : c === "Project Name" ? nameOf.get(o.project) || sap.get(o.project)?.title || null : c === netCol ? o.net || null : o[c]);
const file = name + ".xlsx", book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([cols, ...rows.map((o) => cols.map((c) => cell(o, c)))]), "ME2J"); XLSX.writeFile(book, path.join(out, file));
const read = readMe2j(XLSX.utils.sheet_to_json(XLSX.read(fs.readFileSync(path.join(out, file)), { type: "buffer" }).Sheets.ME2J, { header: 1, raw: true, defval: null, blankrows: false }), file);
if (read.error) { console.error(read.error); process.exit(1); }

// 4. what would change. Lines of an order type that the export does not hold are not missing: they stay as they are
const pairs = (a) => a.map(([id, code]) => ({ id, code })), plan = planImport(read, live, pairs(F.projects), pairs(F.past)), types = new Set(rows.map(typeOf)), typeOfLive = new Map(live.map((r) => [r.id, r.po_type]));
const held = (r) => types.has(typeOfLive.get(r.id)), not_covered = plan.markMissing.filter((r) => !held(r)); plan.markMissing = plan.markMissing.filter(held);
const before = new Map(live.filter((r) => !r.sap_deleted && !r.not_in_sheet_since).map((r) => [item(r), r])), after = new Map(before);
plan.add.forEach((r) => after.set(item(r), r)); plan.update.forEach((u) => after.set(item(u.row), u.row)); [...plan.markDeleted, ...plan.markMissing].forEach((r) => after.delete(item(r)));
const A = F.settings.inventory_asset_classes, PC = F.settings.inventory_profit_centres.profit_centres, cls = makeClassifier(A), rupees = (a, f = (r) => r.total) => cents(a.filter((r) => r.currency === "PKR").reduce((t, r) => t + (+f(r) || 0), 0));
const byClass = (m) => { const o = {}; for (const r of m.values()) (o[cls(r).cls] ||= []).push(r); return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [v.length, rupees(v)]])); }, group = (a, k, v) => a.reduce((m, r) => ((m[k(r)] ||= []).push(v(r)), m), {});
const came = [...new Set([...read.lines, ...read.deletedKeys.values()].map((l) => l.sap_project_code))].sort();
const report = { file, notes, rows: rows.length, without_project: rows.filter((o) => !o.project).map((o) => `${get(o, "purchasing document")}/${get(o, "item")} network ${o.net}: ${get(o, "short text")}`), networks_new, skipped: read.skipped, fiscal_years: read.fiscalYears, order_types: [...types],
  counts: { add: plan.add.length, update: plan.update.length, unchanged: plan.unchanged, deleted: plan.markDeleted.length, missing: plan.markMissing.length, left_out_deleted: plan.leftOut, other_order_type: not_covered.length }, missing_share: plan.missingShare,
  value: { add: rupees(plan.add), deleted: rupees(plan.markDeleted), missing: rupees(plan.markMissing), before: [before.size, rupees([...before.values()])], after: [after.size, rupees([...after.values()])], to_arrive_before: rupees([...before.values()], (r) => r.open_value), to_arrive_after: rupees([...after.values()], (r) => r.open_value) },
  changed_fields: plan.update.flatMap((u) => u.changes).reduce((m, c) => ((m[COMPARE[c.field]] = (m[COMPARE[c.field]] || 0) + 1), m), {}), classes_before: byClass(before), classes_after: byClass(after),
  material_groups_without_class: Object.entries(group(plan.add.filter((r) => !r.is_service && !A.groups[r.material_group]), (r) => r.material_group, (r) => r.description)).map(([g, t]) => `${g}: ${[...new Set(t)].slice(0, 5).join(" | ")} (${t.length})`),
  profit_centres_without_name: [...new Set(came.map((c) => /^[A-Z]+\.\d{2}(\d{4})-/.exec(c)[1]).filter((c) => !PC[c]))], not_in_portal: [...new Set(plan.add.filter((r) => !r.project_id && !r.past_project_id).map((r) => r.sap_project_code))], other_currency: [...new Set(plan.add.filter((r) => r.currency !== "PKR").map((r) => r.currency))],
  projects: came.map((c) => { const a = [...after.values()].filter((r) => r.sap_project_code === c), s = sap.get(c), t = rupees(a); return { id: c, name: nameOf.get(c) || s?.title, lines: a.length, ordered: t, in_sap: s ? cents(s.bought) : null, differs_by: s ? cents(t - s.bought) : null, to_arrive: rupees(a, (r) => r.open_value) }; }) };
fs.writeFileSync(path.join(out, "plan.json"), JSON.stringify(plan)); fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 1));
console.log(JSON.stringify({ ...report, projects: `${came.length} projects, ${report.projects.filter((p) => Math.abs(p.differs_by ?? 1e9) > 2).length} of them differ from SAP's own total (see report.json)` }, null, 1));
