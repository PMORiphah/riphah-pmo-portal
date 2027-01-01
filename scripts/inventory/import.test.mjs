// node scripts/inventory/import.test.mjs      (invented projects and figures only)
import assert from "node:assert/strict";
import { readMe2j, planImport, stepsOf, knownFrom, suggestNetworks, sapIds, coverage, afterPlan, sums, newGroups, newCentres, SKIP, isoDay } from "../../src/inventoryImport.js";
import { twinNames, itemKey } from "../../src/inventoryClass.js";
let n = 0; const ok = (name, f) => { f(); n++; console.log("  ok", name); };

// SAP's own layout: "Item" and "Deletion indicator" twice, no project, no total
const HEAD = ["Purchasing Document", "Item", "Purchasing Doc. Type", "Purchasing Group", "Document Date", "Supplier/Supplying Plant", "Material", "Short Text", "Material Group", "Deletion Indicator", "Item Category",
  "Plant", "Storage Location", "Order Quantity", "Order Unit", "Net Price", "Price Unit", "Currency", "Still to be delivered (qty)", "Still to be delivered (value)", "Still to be invoiced (qty)", "Still to be invoiced (val.)",
  "WBS Element", "Item", "Deletion Indicator", "WBS Element", "Network"];
const L = (po, item, net, o = {}) => { const v = { type: "ZPRJ", day: 46300, sup: "0000100200 Lakeside Traders", text: "Steel Chair", mg: "501", del: "", cat: "", store: "1101", qty: 4, price: 2500, per: 1, cur: "PKR", open: 0, wbs: "", del2: "", wbs2: "", ...o };
  return [po, item, v.type, "P01", v.day, v.sup, "700100", v.text, v.mg, v.del, v.cat, "1100", v.store, v.qty, "EA", v.price, v.per, v.cur, v.open, v.open * v.price / v.per, v.open, v.open * v.price / v.per, v.wbs, "0", v.del2, v.wbs2, net]; };
const sheet = (...rows) => [["Purchasing documents by project"], HEAD, ...rows];
const SAP = [{ sap_id: "IT.261010-01", description: "ROOF WORKS", commitment: "0", expenditure: "40000" }, { sap_id: "IT.271010-02", description: "READING ROOM", commitment: "12000", expenditure: "8000" },
  { sap_id: "IT.271020-01", description: "CLINIC CHAIRS", commitment: "0", expenditure: "20000" }, { sap_id: "RU.272030-01", description: "STUDIO", commitment: "0", expenditure: "7500" }, { sap_id: "IT.221010-01", description: "OLD WORKS", commitment: "0", expenditure: "7500" }];
// the database: what the import's requests would leave behind
let id = 0;
const send = (rows, steps) => { const m = new Map(rows.map((r) => [r.po_number + "/" + r.po_item, { ...r }])), k = (r) => r.po_number + "/" + r.po_item;
  for (const { query, method, body } of steps) {
    if (method === "POST") { assert.equal(query, "on_conflict=po_number,po_item"); body.forEach((r) => m.set(k(r), { id: m.get(k(r))?.id || ++id, ...r })); continue; }
    const [, field, list] = /^(\w+)=in\.\((.+)\)$/.exec(query), of = new Set(list.split(",").map((x) => decodeURIComponent(x).replace(/^"|"$/g, ""))); for (const r of m.values()) if (of.has(String(r[field]))) Object.assign(r, body);
  }
  return [...m.values()]; };
const save = (rows, plan) => send(rows, stepsOf(plan, "2027-01-01"));
const run = (rows, file, choices = {}) => { const read = readMe2j(file, "list.xlsx", { ...knownFrom(rows, SAP, []), choices }); assert.ok(!read.error, read.error); return { read, plan: planImport(read, rows) }; };
const counts = (p) => [p.add.length, p.update.length, p.unchanged, p.markDeleted.length, p.markMissing.length];
const bare = (rows) => rows.map(({ id: _, raw, source, ...r }) => r).sort((a, b) => (a.po_number + a.po_item < b.po_number + b.po_item ? -1 : 1));
const FIRST = sheet(L("61", "00010", "000005001", { open: 4 }), L("61", "00020", "5001", { text: "Desk", price: 30000, per: 1, qty: 1, mg: "502" }), L("62", "10", "5002", { text: "Shelf", price: 5000 }));
const BASE = save([], run([], FIRST, { 5001: "IT.261010-01", 5002: "IT.271010-02" }).plan);

ok("SAP's file as it is: project from the network, total from quantity, price and price unit", () => {
  const { read } = run(BASE, sheet(L("61", "00010", "0000 5001", { qty: 3, price: 1250.55, per: 10, cat: "D", day: 46387 })));
  const [l] = read.lines;
  assert.deepEqual([l.po_item, l.sap_network, l.sap_project_code, l.sap_project_name, l.fiscal_year, l.total, l.is_service, l.po_date, l.supplier_code, l.supplier_name, l.profit_center, l.source],
    ["10", "5001", "IT.261010-01", "ROOF WORKS", "FY 25-26", 375.17, true, "2026-12-31", "0000100200", "Lakeside Traders", "1101", "list.xlsx row 3"]);
  assert.deepEqual([read.networks.length, read.headerRow, read.newest, [...read.remembered]], [0, 2, "2026-12-31", ["5001"]]); assert.ok("Item (2)" in l.raw);
});
ok("a day is read in every form", () => assert.deepEqual([46387, "31.12.2026", "31/12/2026", "2026-12-31", new Date("2026-12-31T00:00:00Z"), "", null, "soon"].map(isoDay), ["2026-12-31", "2026-12-31", "2026-12-31", "2026-12-31", "2026-12-31", null, null, null]));
ok("numbers written as text count; what is not plainly a number stops the import", () => {
  const { read } = run(BASE, sheet(L("61", "10", "5001", { qty: "1,200.50", price: "2.00" }), L("61", "20", "5001", { qty: 1, price: 5, open: 0 }).map((c, i) => (i === 19 ? "1,500.25-" : c)))); assert.equal(read.lines[0].total, 2401); assert.equal(read.lines[1].open_value, -1500.25);
  for (const bad of ["1.200,50", "12 EA", "#REF!", "1,20"]) assert.match(readMe2j(sheet(L("61", "10", "5001", { qty: bad })), "x", knownFrom(BASE)).error, /^Order 61, item 10 has “.*” under “Order Quantity”, which cannot be read as a number/, bad);
});
ok("a file without a needed column, or of another kind, is refused with the reason", () => {
  const drop = (h) => { const i = HEAD.indexOf(h); return sheet(L("61", "10", "5001")).map((r, j) => (j ? r.filter((_, k) => k !== i) : r)); };
  assert.match(readMe2j(drop("Net Price")).error, /lacks the column “Net Price”/); assert.match(readMe2j([["Name", "Amount"], ["a", 1]]).error, /does not look like an SAP ME2J export/); assert.match(readMe2j([]).error, /does not look like/);
  assert.match(readMe2j(sheet(L("61", "10", ""))).error, /No line of this list names a project/); assert.match(readMe2j(sheet(L("61", "10", "9", { wbs: "IT.221010-01" }))).error, /no purchase orders of projects from FY 25-26 on/);
});
ok("a new network is asked for; the one SAP project with the same amount is proposed", () => {
  const file = sheet(L("70", "10", "5003"), L("70", "20", "5003", { text: "Lamp" }), L("71", "10", "5004", { price: 1875 }), L("72", "10", "5005", { del: "L" }));
  const { read, plan } = run(BASE, file); assert.deepEqual(read.networks.map((x) => [x.net, x.lines, x.total, x.texts]), [["5003", 2, 20000, ["Steel Chair", "Lamp"]], ["5004", 1, 7500, ["Steel Chair"]]]);
  assert.deepEqual([read.skipped.waiting, plan.leftOut, plan.add.length], [3, 1, 0]);
  assert.deepEqual(suggestNetworks(read.networks, SAP, knownFrom(BASE).projectOf), { 5003: "IT.271020-01", 5004: "RU.272030-01" });                                              // the reading room also shows 20,000, but has its network
  assert.deepEqual(suggestNetworks(read.networks, SAP, new Map()), { 5004: "RU.272030-01" });                                                                                      // two projects with that amount: no guess
  assert.deepEqual(suggestNetworks([{ net: "1", total: 7500 }, { net: "2", total: 7501 }], SAP, new Map()), {});                                                                   // two networks for one project: no guess
  assert.deepEqual(suggestNetworks([{ net: "1", total: 7500, foreign: true }, { net: "2", total: 0 }], SAP, new Map()), {}); assert.deepEqual(suggestNetworks([{ net: "1", total: 7500 }], SAP.map((p) => ({ ...p, removed: true })), new Map()), {});
  const b = run(BASE, file, { 5003: "it.271020-01", 5004: SKIP }); assert.deepEqual([b.plan.add.length, b.read.skipped.leftOut, b.read.skipped.waiting, b.plan.add[0].sap_project_code, b.plan.add[0].fiscal_year], [2, 1, 0, "IT.271020-01", "FY 26-27"]);
  const later = run(save(BASE, b.plan), file); assert.deepEqual(later.read.networks.map((x) => x.net), ["5004"]);                                                                  // remembered; the one left out is asked again
});
ok("a project ID in the file: on its own line always, on the rest of the network only when the portal does not know that one", () => {
  const file = sheet(L("61", "10", "5001", { wbs2: "RU.272030-01.02" }), L("61", "20", "5001", { text: "Desk", price: 30000, qty: 1, mg: "502" }), L("73", "10", "5009", { wbs: "IT.271020-01" }), L("73", "20", "5009"), L("62", "10", "5002", { text: "Shelf", price: 5000 }));
  const { read } = run(BASE, file); assert.deepEqual(read.lines.map((l) => l.sap_project_code), ["RU.272030-01", "IT.261010-01", "IT.271020-01", "IT.271020-01", "IT.271010-02"]); assert.deepEqual([...read.remembered], ["5001", "5002"]); assert.equal(read.networks.length, 0);
  const three = [...FIRST, L("61", "30", "5001", { text: "Lamp" })], rows = save([], run([], three, { 5001: "IT.261010-01", 5002: "IT.271010-02" }).plan), slip = save(rows, run(rows, three.map((r, i) => (i === 2 ? L("61", "10", "5001", { open: 4, wbs2: "RU.272030-01" }) : r))).plan);
  assert.deepEqual(slip.filter((r) => r.sap_project_code === "RU.272030-01").length, 1); const back = run(slip, three).plan; assert.deepEqual(counts(back), [0, 1, 3, 0, 0]); assert.deepEqual(bare(save(slip, back)), bare(rows));      // one typed slip moves one line, and the next file puts it back
  assert.deepEqual(run(BASE, sheet(L("61", "10", "5001", { wbs2: "RU.272030-01.02" })), { 5001: "IT.271020-01" }).read.lines.map((l) => l.sap_project_code), ["IT.271020-01"]);                                       // a correction counts for every line of the network
});
ok("two project IDs beside one new network are no answer: the network is asked for", () => {
  const f = sheet(L("73", "10", "5009", { wbs: "IT.271020-01" }), L("73", "20", "5009", { wbs2: "RU.272030-01" }), L("73", "30", "5009", { wbs2: "RU.272030-01" }), L("73", "40", "5009")), { read } = run(BASE, f);
  assert.deepEqual([read.networks.map((x) => [x.net, x.lines]), read.skipped.waiting, read.lines.length], [[["5009", 4]], 4, 0]);      // a network has one project in SAP
  assert.deepEqual(run(BASE, f, { 5009: "RU.272030-01" }).read.lines.map((l) => l.sap_project_code), Array(4).fill("RU.272030-01"));
});
ok("a project ID that neither SAP nor the portal knows is not believed: IDs pulled down in Excel, or a typing mistake", () => {
  const down = (net, col) => sheet(...Array.from({ length: 5 }, (_, i) => L("87", String(i + 1), net, { [col]: `IT.271010-0${i + 2}` }))), ids = (a) => a.read.lines.map((l) => l.sap_project_code), none = [[["5009", 5]], 5, 0], asked = ({ read }) => [read.networks.map((x) => [x.net, x.lines]), read.skipped.waiting, read.lines.length];
  assert.deepEqual(asked(run(BASE, down("5009", "wbs"))), none); assert.deepEqual(ids(run(BASE, down("5001", "wbs2"))), Array(5).fill("IT.261010-01"));                       // -02 is the reading room, -03 to -06 are nobody
  const typo = (net) => sheet(L("88", "1", net, { wbs: "IT.271020-10" }), ...Array.from({ length: 4 }, (_, i) => L("88", String(i + 2), net))); assert.deepEqual(asked(run(BASE, typo("5009"))), none); assert.deepEqual(ids(run(BASE, typo("5001"))), Array(5).fill("IT.261010-01"));
  assert.equal(run(BASE, sheet(L("61", "10", "5001"), L("88", "1", "", { wbs: "IT.271020-10" }))).read.skipped.noProject, 1); assert.deepEqual(ids(run(BASE, sheet(L("88", "1", "", { wbs: "IT.271020-01" })))), ["IT.271020-01"]);      // a line without a network
  // Invented IDs from before this rule: SAP's own file puts every line back as long as one has kept the right one.
  const torn = BASE.map((r, i) => (r.sap_network === "5001" && i ? { ...r, sap_project_code: `IT.261010-${40 + i}`, sap_project_name: null } : r)), more = [...torn, { ...torn[1], id: 905, po_item: "95" }], known = knownFrom(more, SAP, []); assert.equal(known.projectOf.get("5001"), "IT.261010-01");
  assert.deepEqual(bare(save(torn, run(torn, FIRST).plan)), bare(BASE));
});
ok("a wrong project of a network is corrected, and stays corrected", () => {
  const fixed = run(BASE, FIRST, { 5001: "IT.271020-01" }); assert.deepEqual(counts(fixed.plan), [0, 2, 1, 0, 0]); assert.deepEqual(fixed.plan.update[0].changes.map((c) => c.field).sort(), ["fiscal_year", "sap_project_code", "sap_project_name"]);
  const rows = save([...BASE, { ...BASE[0], id: 900, po_item: "90", sap_deleted: true }, { ...BASE[0], id: 901, po_item: "91", po_type: "ZLOC" }], fixed.plan);
  assert.equal(knownFrom(rows).projectOf.get("5001"), "IT.271020-01"); assert.deepEqual(counts(run(rows, FIRST).plan), [0, 0, 3, 0, 0]);
  assert.equal(knownFrom([{ sap_network: "5001", sap_project_code: "IT.261010-01", sap_deleted: true }]).projectOf.get("5001"), "IT.261010-01");
});
ok("a wrong answer for a new network does no harm to the project it names, and can be put right later", () => {
  const clinic = sheet(L("70", "10", "5003"), L("70", "20", "5003", { text: "Lamp" })), full = [...FIRST, ...clinic.slice(2)], rows = save(BASE, run(BASE, clinic, { 5003: "IT.271020-01" }).plan), studio = sheet(L("75", "10", "5006", { price: 1875 }));
  const wrong = run(rows, studio, { 5006: "IT.261010-01" }); assert.deepEqual(counts(wrong.plan), [1, 0, 0, 0, 0]);                                                                                                 // the roof works' own lines are not in this file: untouched
  const after = save(rows, wrong.plan), again = run(after, [...full, ...studio.slice(2)]); assert.deepEqual(counts(again.plan), [0, 0, 6, 0, 0]);                                                                    // an ordinary import in between
  const right = run(save(after, again.plan), studio, { 5006: "RU.272030-01" }); assert.deepEqual(counts(right.plan), [0, 1, 0, 0, 0]);
  assert.deepEqual(bare(save(after, right.plan)), bare(save(rows, run(rows, studio, { 5006: "RU.272030-01" }).plan)));
});
ok("a corrected network takes its other lines along, those that the file does not hold", () => {
  const rows = [...BASE, { ...BASE[0], id: 901, po_number: "90", po_type: "ZLOC" }, { ...BASE[0], id: 902, po_number: "90", po_item: "20", po_type: "ZLOC" }, { ...BASE[0], id: 903, po_number: "90", po_item: "30", po_type: "ZLOC", sap_deleted: true }], file = FIRST.slice(0, 3);
  const a = run(rows, file, { 5001: "IT.271020-01" }); assert.deepEqual(counts(a.plan), [0, 1, 0, 0, 1]); assert.deepEqual(a.plan.moved.map((u) => [u.cur.id || u.cur.po_item, u.set.sap_project_code, u.set.fiscal_year, u.set.sap_project_name]),
    [[BASE[1].id, "IT.271020-01", "FY 26-27", "CLINIC CHAIRS"], [901, "IT.271020-01", "FY 26-27", "CLINIC CHAIRS"], [902, "IT.271020-01", "FY 26-27", "CLINIC CHAIRS"], [903, "IT.271020-01", "FY 26-27", "CLINIC CHAIRS"]]);
  const now = save(rows, a.plan), b = run(now, file); assert.equal(knownFrom(now).projectOf.get("5001"), "IT.271020-01"); assert.deepEqual([counts(b.plan), b.plan.moved.length], [[0, 0, 1, 0, 0], 0]);           // the next file does not put it back
  assert.equal(now.filter((r) => r.sap_network === "5001" && r.sap_project_code !== "IT.271020-01").length, 0); assert.deepEqual(run(rows, FIRST).plan.moved, []);
});
ok("a correction that breaks off half-way is not taken back by the next import, wherever it breaks", () => {
  const many = [...FIRST, ...Array.from({ length: 30 }, (_, i) => L("89", String(i + 1), "0000 5001", { text: "Lamp" }))], rows = save([], run([], many, { 5001: "IT.261010-01", 5002: "IT.271010-02" }).plan).map((r, i) => ({ ...r, sap_network: i % 7 || r.sap_network !== "5001" ? r.sap_network : "00005001" }));
  const { plan } = run(rows, many.slice(0, 20), { 5001: "IT.271020-01" }), steps = stepsOf(plan, "2027-01-01", 5), end = bare(send(rows, steps)); assert.equal(plan.corrected.length, 1); assert.equal(plan.corrected[0].networks.length, 2); assert.ok(steps.length > 5 && plan.moved.length > 10);
  for (let cut = 1; cut <= steps.length; cut++) {
    const left = send(rows, steps.slice(0, cut)), next = run(left, many.slice(0, 20)); assert.equal(next.read.networks.length, 0, String(cut)); assert.deepEqual(bare(save(left, next.plan)), end, String(cut));
  }
  const gone = run(BASE, FIRST.map((r, i) => (i === 2 || i === 3 ? r.map((c, k) => (k === HEAD.indexOf("Deletion Indicator") ? "L" : c)) : r)), { 5001: "IT.271020-01" }); assert.deepEqual(gone.plan.corrected.map((c) => [c.networks, c.set.sap_project_code, c.set.sap_project_name]), [[["5001"], "IT.271020-01", "CLINIC CHAIRS"]]);      // all its lines deleted in SAP
  const own = many.map((r, i) => (i === 3 ? r.map((c, k) => (k === HEAD.indexOf("WBS Element") ? "RU.272030-01" : c)) : r)), typed = run(rows, own), fixed = run(rows, own, { 5001: "IT.271020-01" });      // a line that names its own project goes with its corrected network
  assert.deepEqual([...new Set(typed.read.lines.map((l) => l.sap_project_code))].includes("RU.272030-01"), true); assert.deepEqual(fixed.read.lines.filter((l) => l.sap_network === "5001").map((l) => l.sap_project_code).filter((c) => c !== "IT.271020-01"), []);
  const stands = save(rows, typed.plan), put = run(stands, own, { 5001: "IT.271020-01" }).plan; assert.deepEqual(bare(send(stands, stepsOf(put))), bare(save(stands, put)));
  assert.deepEqual(run(BASE, FIRST).plan.corrected, []); assert.deepEqual(stepsOf(run(BASE, FIRST).plan), []);
});
ok("a date that cannot be read stops the import like a number", () => {
  for (const bad of ["31.12.26", "12/31/2026", "31-Dec-2026", "20261231", "31.02.2026", 20261231]) assert.match(readMe2j(sheet(L("61", "10", "5001", { day: bad })), "x", knownFrom(BASE)).error, /^Order 61, item 10 has “.*” under “Document Date”, which cannot be read as a date/, String(bad));
  const mac = sheet(L("61", "10", "5001", { day: 46387 - 1462 }), L("61", "20", "5001", { day: "31.12.2026" })), read = readMe2j(mac, "x", { ...knownFrom(BASE), day0: 1462 });      // a workbook that counts from 1904
  assert.deepEqual(read.lines.map((l) => [l.po_date, l.raw["Document Date"]]), [["2026-12-31", "2026-12-31"], ["2026-12-31", "2026-12-31"]]); assert.equal(read.newest, "2026-12-31");
});
ok("an empty cell or an Excel error where SAP has a figure, a currency or a date stops the import, also on a line of a new network", () => {
  const empty = (h, net, v = null) => { const f = [...FIRST, L("70", "10", net)]; f[5] = f[5].map((c, i) => (i === HEAD.indexOf(h) ? v : c)); return readMe2j(f, "x", knownFrom(BASE)).error; };
  for (const h of ["Order Quantity", "Net Price", "Price Unit", "Currency", "Document Date", "Still to be delivered (qty)", "Still to be delivered (value)", "Still to be invoiced (qty)", "Still to be invoiced (val.)"])
    for (const net of ["5001", "5003"]) assert.equal(empty(h, net), `Order 70, item 10 has nothing under “${h}” (the cell is empty or shows an Excel error). Export the list from SAP as an Excel file (.xlsx) and choose that one.`);
  assert.match(empty("Still to be delivered (value)", "5003", "#REF!"), /^Order 70, item 10 has “#REF!” under/);      // and not only once the network has its project
  for (const h of ["Supplier/Supplying Plant", "Material", "Short Text", "Material Group", "Order Unit", "Plant", "Storage Location", "Item Category"]) assert.equal(empty(h, "5001"), undefined, h);
});
ok("rows of subtotals are no lines; a line without its order number or item stops the import", () => {
  const named = (i, po, item, text = "Shelf") => readMe2j(FIRST.map((r, j) => (j === i ? r.map((c, k) => (k === 0 ? po : k === 1 ? item : k === HEAD.indexOf("Short Text") ? text : c)) : r)), "x", knownFrom(BASE)).error;
  assert.equal(named(4, null, "10"), "The line “Shelf” has nothing under “Purchasing Document” (the cell is empty or shows an Excel error). Export the list from SAP as an Excel file (.xlsx) and choose that one.");      // equal order numbers merged for looks
  assert.match(named(4, "62", ""), /^The line “Shelf” has nothing under “Item”/); assert.equal(named(4, null, null), undefined); assert.equal(named(4, "62", null, ""), undefined);
  const sub = (po, net) => HEAD.map((h) => ({ "Purchasing Document": po, Network: net, "Order Quantity": 5, "Still to be delivered (value)": 10000 })[h] ?? null), f = [...FIRST.slice(0, 4), sub("61", "5001"), sub("", "5001"), FIRST[4], sub("62", "5002"), sub("62", ""), sub("", "")];
  const { read, plan } = run(BASE, f); assert.equal(read.lines.length, 3); assert.deepEqual(counts(plan), [0, 0, 3, 0, 0]); assert.equal(read.skipped.noProject, 0);
});
ok("without the price unit or the currency no total is right: the list is refused, unless it has its own totals", () => {
  const drop = (rows, ...h) => { const cut = rows[1].map((x, i) => (h.includes(x) ? i : -1)); return rows.map((r, i) => (i ? r.filter((_, k) => !cut.includes(k)) : r)); }, no = (rows) => readMe2j(rows, "x", knownFrom(BASE)).error;
  assert.match(no(drop(FIRST, "Price Unit")), /lacks the column “Price unit”/); assert.match(no(drop(FIRST, "Price Unit", "Currency")), /lacks the columns “Price unit”, “Currency”/); assert.match(no(FIRST.map((r, i) => (i === 1 ? r.map((h) => (h === "Currency" ? "Crcy" : h)) : r))), /lacks the column “Currency”/);
  const withTotal = (v) => [FIRST[0], [...HEAD, "Total"], ...FIRST.slice(2).map((r, i) => [...r, i ? 999 : v])]; assert.deepEqual(run([], drop(withTotal(550), "Price Unit"), { 5001: "IT.261010-01", 5002: SKIP }).read.lines.map((l) => l.total), [550, 999]);
  assert.match(no(drop(withTotal(null), "Price Unit")), /^Order 61, item 10 has nothing under “Total”/); assert.equal(run(BASE, withTotal(null)).read.lines[0].total, 10000);
});
ok("what somebody does to SAP's list in Excel is named, or does no harm", () => {
  const two = [...FIRST.slice(0, 4), HEAD, ...FIRST.slice(4)]; assert.deepEqual(counts(run(BASE, two).plan), [0, 0, 3, 0, 0]);                                                                                      // a second list below the first, with its headings
  const gap = (h) => FIRST.map((r, i) => (i ? [...r.slice(0, HEAD.indexOf(h)), null, ...r.slice(HEAD.indexOf(h))] : r)), no = (rows) => readMe2j(rows, "x", knownFrom(BASE)).error;
  assert.match(no(gap("Net Price")), /^Column P of this list has no heading/); const late = FIRST.map((r, i) => (i ? [...r.slice(0, -1), null, r.at(-1)] : r)); assert.match(no(late), /^Column AA of this list has no heading/);
  const drop = (...h) => { const cut = HEAD.map((x, i) => (h.includes(x) ? i : -1)); return FIRST.map((r, i) => (i ? r.filter((_, k) => !cut.includes(k)) : r)); };
  assert.match(no(drop("Deletion Indicator")), /lacks the column “Deletion indicator” \(of the item\)/); assert.deepEqual(run(BASE, drop("Material Group", "Document Date")).read.lacks, ["Document Date", "Material Group"]); assert.deepEqual(run(BASE, FIRST).read.lacks, []);
});
ok("a list without the mark for deleted items is noticed", () => {
  const flagged = sheet(L("61", "10", "5001", { open: 4 }), L("61", "20", "5001", { text: "Desk", price: 30000, qty: 1, mg: "502", del2: "L" }), L("62", "10", "5002", { text: "Shelf", price: 5000 })), rows = save(BASE, run(BASE, flagged).plan);
  assert.equal(run(rows, flagged).plan.undeleted, 0); assert.equal(run(rows, FIRST).plan.undeleted, 1); assert.equal(run(rows, [...FIRST, L("62", "20", "5002", { del: "L" })]).plan.undeleted, 0);
  // Only one of SAP's two columns: lines that SAP deleted and the portal never had would come in as new.
  const one = HEAD.indexOf("Deletion Indicator"), cut = (rows) => rows.map((r, i) => (i ? r.filter((_, k) => k !== one) : r)), flag = (rows) => run(BASE, rows).read.noFlag;
  assert.deepEqual([flag(FIRST), flag(cut(FIRST)), flag(cut(flagged)), flag(cut([...FIRST, L("99", "10", "5050", { del2: "L" })]))], [false, true, false, false]);
  const gone = run(rows, cut(FIRST)); assert.deepEqual([gone.read.noFlag, gone.plan.undeleted, gone.plan.older], [true, 1, null]); assert.equal(run(rows, FIRST).plan.older.back, 1);      // the missing column is named, not the file's age
});
ok("a line whose network or project is not known is not called missing, and a deleted one is marked whoever's it is", () => {
  const f = (o) => [...FIRST.slice(0, 3), L("61", "20", "5001", { text: "Desk", price: 30000, qty: 1, mg: "502", ...o }), FIRST[4]], swap = (rows, net) => rows.map((r, i) => (i === 3 ? [...r.slice(0, -1), net] : r));
  for (const net of ["", null]) { const a = run(BASE, swap(f(), net)); assert.deepEqual([counts(a.plan), a.read.skipped.noProject], [[0, 0, 2, 0, 0], 1]); }
  for (const net of ["", "5050"]) { const a = run(BASE, swap(f({ del2: "L" }), net)); assert.deepEqual([counts(a.plan), a.read.skipped.noProject, a.read.networks.length, a.plan.leftOut], [[0, 0, 2, 1, 0], 0, 0, 0]); }
  assert.deepEqual(counts(run(BASE, swap(f(), "5050"), { 5050: SKIP }).plan), [0, 0, 2, 0, 1]);      // SAP has moved it to a project that the PMO leaves out: it leaves this one
  const gone = run(BASE, sheet(L("99", "10", "5050", { del2: "L" }))); assert.deepEqual([counts(gone.plan), gone.plan.leftOut], [[0, 0, 0, 0, 0], 1]);
  assert.match(readMe2j(sheet(L("98", "10", ""), L("99", "10", "", { del2: "L" })), "x", knownFrom(BASE)).error, /No line of this list names a project/);
});
ok("new, changed, unchanged, deleted, missing and back; the same file twice changes nothing", () => {
  const second = sheet(L("61", "10", "5001", { open: 1 }), L("61", "20", "5001", { text: "Desk", price: 30000, qty: 1, mg: "502", del2: "L" }), L("61", "30", "5001", { text: "Lamp" }));
  const a = run(BASE, second); assert.deepEqual(counts(a.plan), [1, 1, 0, 1, 0]); assert.deepEqual(a.plan.update[0].changes.map((c) => [c.field, c.from, c.to]), [["open_qty", 4, 1], ["open_value", 10000, 2500], ["to_invoice_qty", 4, 1], ["to_invoice_value", 10000, 2500]]);
  const rows = save(BASE, a.plan); assert.deepEqual(counts(run(rows, second).plan), [0, 0, 3, 0, 0]); assert.equal(rows.find((r) => r.po_number === "62").not_in_sheet_since, null);      // a project the file does not hold stays
  const c = run(rows, sheet(L("61", "10", "5001", { open: 1 }))); assert.deepEqual(counts(c.plan), [0, 0, 1, 0, 1]); assert.deepEqual(c.plan.lost, [{ fy: "FY 25-26", missing: 1, of: 2 }]); assert.deepEqual(a.plan.lost, []);
  const gone = save(rows, c.plan), d = run(gone, second); assert.deepEqual(d.plan.update.map((u) => [u.row.po_item, u.back]), [["30", "missing"]]); assert.deepEqual(bare(save(gone, d.plan)), bare(rows));                // the right file after a cut-short one puts everything right
  const e = run(rows, FIRST); assert.deepEqual(e.plan.update.map((u) => [u.row.po_item, u.back]), [["10", null], ["20", "deleted"]]);
  assert.deepEqual([sums(afterPlan(BASE)), sums(afterPlan(BASE, a.plan))], [{ lines: 3, total: 60000, open: 10000 }, { lines: 3, total: 40000, open: 2500 }]);
  const row = a.plan.add[0], keys = (r) => Object.keys(r).sort().join(); assert.equal(keys(row), keys(a.plan.update[0].row));                                                                  // the Data API wants the same keys on every row
});
ok("lines of a document type that the file does not hold stay as they are", () => {
  const rows = [...BASE, { ...BASE[0], id: 77, po_number: "90", po_type: "ZLOC" }], { plan } = run(rows, FIRST); assert.deepEqual(counts(plan), [0, 0, 3, 0, 0]); assert.deepEqual(plan.otherType.map((r) => r.id), [77]); assert.deepEqual(run(rows, FIRST.slice(0, 3)).plan.lost, [{ fy: "FY 25-26", missing: 1, of: 2 }]);
  assert.deepEqual(run(rows, [...FIRST, L("91", "10", "5001", { type: "ZLOC" })]).plan.markMissing.map((r) => r.id), [77]);
});
ok("every year that loses lines is named, also one that the file does not hold", () => {
  const ten = sheet(...Array.from({ length: 10 }, (_, i) => L("85", String(i + 1), "5001"))), rows = save(BASE, run(BASE, [...FIRST, ...ten.slice(2)]).plan), a = run(rows, ten.slice(0, 5), { 5001: "IT.271020-01" });
  assert.deepEqual([a.read.fiscalYears, a.plan.lost], [["FY 26-27"], [{ fy: "FY 25-26", missing: 9, of: 12 }]]);
});
ok("an older file is told by its newest order, or by lines that go back", () => {
  const later = save(BASE, run(BASE, [...FIRST, L("80", "10", "5001", { day: 46380 })]).plan), { plan } = run(later, FIRST); assert.deepEqual(plan.older, { newest: isoDay(46300), last: isoDay(46380), back: 0, codes: [], few: false });
  const many = (open) => sheet(...Array.from({ length: 6 }, (_, i) => L("81", String(i + 1), "5001", { open }))), came = save(BASE, run(BASE, many(0)).plan); assert.deepEqual(run(came, many(4)).plan.older, { newest: isoDay(46300), last: null, back: 6, codes: [], few: false });
  assert.equal(run(save(BASE, run(BASE, many(4)).plan), many(0)).plan.older, null); assert.equal(run(BASE, FIRST).plan.older, null);
  // One line is enough, a delivery or an invoice; as many lines that move on are an ordinary import.
  const two = (a, b) => { const f = sheet(L("86", "10", "5001"), L("86", "20", "5001")), [v, w, q, x] = ["Still to be delivered (qty)", "Still to be delivered (value)", "Still to be invoiced (qty)", "Still to be invoiced (val.)"].map((h) => HEAD.indexOf(h)); f[2][v] = a; f[2][w] = a * 2500; f[3][q] = b; f[3][x] = b * 2500; return f; };
  const held = save(BASE, run(BASE, two(2, 2)).plan), back = (a, b) => run(held, two(a, b)).plan.older?.back; assert.deepEqual([back(2, 2), back(4, 2), back(2, 4), back(4, 4), back(4, 1), back(1, 4), back(1, 1)], [undefined, 1, 1, 2, undefined, undefined, undefined]);
  assert.equal(run(held, two(4, 2)).plan.older.few, false);                                                                                                 // a list in which nothing moves on wants a tick, also for one line
});
ok("one project that is older in the file than in the portal is told, though the others move on", () => {
  const open = ["Still to be delivered (qty)", "Still to be delivered (value)"].map((h) => HEAD.indexOf(h)), inv = ["Still to be invoiced (qty)", "Still to be invoiced (val.)"].map((h) => HEAD.indexOf(h)), put = (r, [q, v], n) => { r[q] = n; r[v] = n * 2500; return r; };
  const list = (a, b, n = 3) => sheet(...Array.from({ length: n }, (_, i) => L("91", String(i + 1), "5001", { open: a })), ...Array.from({ length: 9 }, (_, i) => L("92", String(i + 1), "5002", { open: b }))), held = (n) => save(BASE, run(BASE, list(1, 4, n)).plan);
  assert.deepEqual(run(held(3), list(4, 1)).plan.older, { newest: isoDay(46300), last: null, back: 3, codes: ["IT.261010-01"], few: false }); assert.deepEqual(run(held(1), list(4, 1, 1)).plan.older, { newest: isoDay(46300), last: null, back: 1, codes: ["IT.261010-01"], few: true });      // one or two lines are told, without a tick
  const mixed = list(1, 1); for (let i = 2; i < 5; i++) { put(mixed[i], open, 4); put(mixed[i], inv, 0); } assert.equal(run(held(3), mixed).plan.older, null);                                                     // delivered, taken back, and invoiced meanwhile: that is later, not earlier
  assert.deepEqual(run(held(3), list(4, 4)).plan.older, { newest: isoDay(46300), last: null, back: 3, codes: [], few: false });
  assert.equal(run(held(3), list(1, 1).map((r, i) => (i > 1 && i < 5 ? L("91", String(i - 1), "5001", { open: 5, qty: 8 }) : r))).plan.older, null);                                          // an order that SAP has raised is no older file
});
ok("a layout without a column keeps what the portal holds there", () => {
  const cut = ["Material Group", "Purchasing Group", "Storage Location"].map((h) => HEAD.indexOf(h)), { read, plan } = run(BASE, FIRST.map((r, i) => (i ? r.filter((_, k) => !cut.includes(k)) : r)));
  assert.deepEqual(read.absent.sort(), ["material_group", "profit_center", "purchasing_group"]); assert.deepEqual(counts(plan), [0, 0, 3, 0, 0]);
});
ok("links to the portal's projects are kept when a code is not found or used twice", () => {
  const read = readMe2j(FIRST, "x", knownFrom(BASE)), rows = BASE.map((r) => ({ ...r, project_id: r.po_number === "62" ? "p2" : null, past_project_id: r.po_number === "61" ? "old" : null }));
  assert.deepEqual(counts(planImport(read, rows, [], [])), [0, 0, 3, 0, 0]); const p = planImport(read, rows, [{ id: "p9", code: "IT.271010-02" }, { id: "a", code: "IT.261010-01" }, { id: "b", code: " it.261010-01" }], []); assert.deepEqual(p.update.map((u) => [u.row.po_number, u.row.project_id]), [["62", "p9"]]);
});
ok("the IDs to run ME2J with, each once, with the reason; and how the file fits them", () => {
  const ids = sapIds({ projects: [{ code: "IT.271010-02", name: "Reading room", amount_released: "5" }, { code: "IT.271020-01", name: "Clinic", amount_released: 0 }, { code: "-", name: "No ID yet", amount_released: 9 }, { code: "RU.272030-01", name: "Studio", amount_released: 1 }],
    past: [{ code: "IT.261010-01", name: "Roof", status: "open" }, { code: "IT.261010-07", name: "Done", status: "closed" }, { code: "IT.221010-01", name: "Too old", status: "open" }], rows: BASE });
  assert.deepEqual(ids.map((x) => [x.code, x.why]), [["IT.261010-01", "past"], ["IT.271010-02", "year"], ["RU.272030-01", "year"]]);
  assert.deepEqual(sapIds({ rows: [{ ...BASE[0], delivery_status: "partly" }, { ...BASE[2], delivery_status: "delivered" }] }).map((x) => x.why), ["arriving"]);
  const fine = BASE.map((r) => ({ ...r, delivery_status: "delivered", to_invoice_value: 0 })), list = (rows, sap) => sapIds({ rows, sap }).map((x) => [x.code, x.name, x.why]); assert.deepEqual(list(fine, [{ sap_id: "IT.261010-01", commitment: 0, expenditure: 40003 }, { sap_id: "IT.271020-01", expenditure: 9 }]), []);
  assert.deepEqual(list([{ ...fine[0], to_invoice_value: 5 }, ...fine.slice(1)], []), [["IT.261010-01", "ROOF WORKS", "arriving"]]); assert.deepEqual(list(fine, [{ sap_id: "IT.271010-02", commitment: "30", expenditure: "20000" }, { sap_id: "IT.261010-01", expenditure: 90000, removed: true }]), [["IT.271010-02", "READING ROOM", "arriving"]]);
  const past = [{ code: "IT.271020-01", name: "Clinic", status: "closed" }], year = [{ code: "RU.272030-01", name: "Studio", amount_released: 0 }], more = (sap) => sapIds({ past, projects: year, rows: fine, sap }).map((x) => [x.code, x.name, x.why]);      // closed or without a release, and no line of it here
  assert.deepEqual(more([{ sap_id: "IT.271020-01", expenditure: 200000 }, { sap_id: "RU.272030-01", commitment: 9 }, { sap_id: "IT.271030-01", expenditure: 200000 }]), [["IT.271020-01", "Clinic", "arriving"], ["RU.272030-01", "Studio", "arriving"]]); assert.deepEqual(more([{ sap_id: "IT.271020-01", expenditure: 3 }]), []);
  const c = coverage(ids, readMe2j(FIRST, "x", knownFrom(BASE)), SAP); assert.deepEqual([c.of, c.here, c.lacking.map((x) => [x.code, x.cost])], [3, 2, [["RU.272030-01", 7500]]]);
});
ok("new material groups and profit centres are found, with a name and a site to check", () => {
  const { read } = run(BASE, sheet(L("61", "10", "5001", { mg: "501" }), L("61", "20", "5001", { mg: "777", text: "Kiln" }), L("61", "30", "5001", { mg: "888", cat: "D" }), L("62", "10", "5002", { store: "2101" })));
  assert.deepEqual(newGroups(read.lines, { groups: { 501: "equipment" } }), [{ group: "777", lines: 1, texts: ["Kiln"] }]);
  const map = { sites: ["Northbridge", "Eastgate"], stores: { 2101: "Eastgate" }, profit_centres: {} }, cc = [{ name: "Workshop Two (Code:1010200)" }, { name: "Workshop Northbridge (Code:1010000)" }, { name: "General" }];
  assert.deepEqual(newCentres(read.lines, map, cc, []), [{ pc: "1010", lines: 4, name: "Workshop Northbridge", site: "Northbridge" }]); assert.equal(newCentres(read.lines, map, cc, [{ code: "IT.271010-09", campus: "Eastgate" }])[0].site, "Eastgate");
  assert.equal(newCentres(read.lines.slice(3), map, [], [])[0].site, "Eastgate"); assert.deepEqual(newCentres(read.lines.slice(0, 1), map, [], []), [{ pc: "1010", lines: 1, name: "", site: "" }]); assert.deepEqual(newCentres(read.lines, { ...map, profit_centres: { 1010: {} } }), []);
});
ok("a new line shows the plain name of an identical item, without its note or class", () => {
  const rows = [{ id: 1, description: "CHAIR  STL", is_service: false }, { id: 2, description: "chair stl", is_service: false }, { id: 3, description: "chair stl", is_service: true }], t = twinNames(rows, new Map([[1, { plain_name: "Steel chair", item_kind: "chair", note: "n", suggested_class: "building" }]]));
  assert.deepEqual(rows.map((r) => t.get(itemKey(r))?.plain_name), ["Steel chair", "Steel chair", undefined]); assert.deepEqual(t.get(itemKey(rows[1])), { plain_name: "Steel chair", item_kind: "chair", twin: true }); assert.equal(twinNames(rows, null).size, 0);
});
console.log(`${n} passed`);
