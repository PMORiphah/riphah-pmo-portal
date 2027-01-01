/* ═══════════════════════════════════════════════════════════════════════════
   INVENTORY IMPORT: reading an SAP ME2J sheet (PMO, 29 Oct 2026)

   Pure functions, no React and no network, so they can be checked in Node
   against a real export. The PMO picks the ME2J .xlsx on the Inventory page;
   readMe2j() turns the sheet's rows into inventory_items rows (the same rules
   the FY 25-26 load used on 26 Oct 2026), and planImport() compares them with
   what the portal holds:
     new        in the sheet, not in the portal                → added
     changed    in both, some figure or text differs           → updated
     back       marked earlier, in the sheet again              → updated, mark cleared
     deleted    SAP deletion flag "L" on a line the portal has  → marked "Deleted in SAP"
     missing    the portal has it (same project), the sheet      → marked "Not in latest SAP sheet"
                does not                                          (kept, out of the totals; PMO decision)
     skipped    deleted in SAP and never loaded, or no project
   Key = PO number + PO item. The fiscal year comes from the SAP project ID
   (IT.261107-04 → 26 → FY 25-26; 27 → FY 26-27).

   SAP's file as it is (PMO, 1 Jan 2027): it names no projects, only networks, and has no totals. Both are filled in here:
   the project from the network (the portal's own lines know which is whose), the total = order quantity × net price ÷ price
   unit. A network nobody knows yet is matched to the one SAP project whose purchases add up to the same amount, and the PMO
   confirms or chooses. Lines of an order type the file does not hold are not "missing": they stay as they are.
   ═══════════════════════════════════════════════════════════════════════════ */

const CODE_RE = /^[A-Z]{2,}\.\d{6}-\d+$/;
export const normCode = (c) => String(c ?? "").replace(/\s+/g, "").toUpperCase();
export const fyOfCode = (code) => {
  const m = /^[A-Z]+\.(\d{2})\d{4}-/.exec(normCode(code));
  if (!m) return null;
  const y = Number(m[1]);
  return `FY ${String(y - 1).padStart(2, "0")}-${String(y).padStart(2, "0")}`;
};

// Columns the import needs, by their ME2J heading (compared without case or extra spaces; the messages spell them as SAP does).
const NEED = {
  po: "Purchasing Document", item: "Item", text: "Short Text", qty: "Order Quantity", price: "Net Price", cat: "Item Category",
  del: "Deletion indicator", openQty: "Still to be delivered (qty)", openVal: "Still to be delivered (value)",
};
const OPTIONAL = {
  type: "Purchasing Doc. Type", group: "Purchasing Group", date: "Document Date", supplier: "Supplier/Supplying Plant",
  material: "Material", mg: "Material Group", plant: "Plant",
  store: "Storage location", unit: "Order Unit", per: "Price unit", cur: "Currency", wbs: "WBS element", total: "Total",
  invQty: "Still to be invoiced (qty)", invVal: "Still to be invoiced (val.)", name: "Project Name", network: "Network",
};
// The inventory fields of the optional columns. A layout without such a column leaves what the portal holds as it is.
const FIELDS = {
  type: ["po_type"], group: ["purchasing_group"], date: ["po_date"], supplier: ["supplier_code", "supplier_name"], material: ["material"],
  mg: ["material_group"], plant: ["plant"], store: ["profit_center"], unit: ["unit"], cur: ["currency"],
  invQty: ["to_invoice_qty"], invVal: ["to_invoice_value"], network: ["sap_network"],
};
const cents = (n) => Math.round(n * 100) / 100;
/** "0000 5000651 " → "5000651" */
export const normNet = (v) => String(v ?? "").replace(/\s+/g, "").replace(/^0+/, "");
export const SKIP = "skip";      // the PMO's choice "leave these lines out" for a network
const key = (h) => String(h ?? "").replace(/\s+/g, " ").trim().toLowerCase();
const isPo = (c) => key(c) === key(NEED.po);
const letter = (i) => (i > 25 ? letter(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + i % 26);      // 20 → "U"
const blank = (v) => v === null || v === undefined || (typeof v === "string" && v.trim() === "");
const str = (v) => blank(v) ? null : String(v).replace(/ /g, " ").trim();
// 1234.5 · "1,234.50" · "1,234.50-" (SAP's minus). Anything else is NaN and stops the import: never a silent 0.
const num = (v) => {
  if (blank(v)) return 0;
  if (typeof v === "number") return v;
  const s = String(v).trim();
  return /^-?(\d{1,3}(,\d{3})+|\d+)?(\.\d+)?-?$/.test(s) && /\d/.test(s) ? Number(s.replace(/[,-]/g, "")) * (s.includes("-") ? -1 : 1) : NaN;
};
// Excel day number, "22.10.2025", "2025-10-22" or a Date → "2025-10-22". Anything else, and a day that does not exist, is null.
export const isoDay = (v) => {
  if (blank(v)) return null;
  const s = String(v).trim(), m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(s), text = typeof v !== "number" && !(v instanceof Date);
  const said = m ? [m[3], m[2].padStart(2, "0"), m[1].padStart(2, "0")].join("-") : (/^\d{4}-\d{2}-\d{2}/.exec(s) || [])[0];
  const d = text ? new Date(said || NaN) : v instanceof Date ? v : new Date(Math.round((v - 25569) * 864e5));
  if (isNaN(d) || d.getUTCFullYear() < 1990 || d.getUTCFullYear() > 2100) return null;
  const day = d.toISOString().slice(0, 10);
  return text && day !== said ? null : day;      // 31.02.2026
};

const costOf = (p) => cents(Number(p.commitment || 0) + Number(p.expenditure || 0));      // what SAP shows as ordered and as spent

/** A project ID, also out of a part of it ("IT.261107-04.01" → "IT.261107-04"). */
const idIn = (v) => (/^[A-Z]{2,}\.\d{6}-\d+/.exec(normCode(v)) || [])[0] || null;
/** The profit centre in a project ID: IT.261107-04 → 1107. */
export const centreOf = (code) => (/^[A-Z]+\.\d{2}(\d{4})-/.exec(normCode(code)) || [])[1] || null;
/** The inventory holds FY 25-26 and later (PMO, 25 Nov 2026). */
export const inScope = (code) => { const m = /^[A-Z]{2,}\.(\d{2})\d{4}-\d+$/.exec(normCode(code)); return !!m && Number(m[1]) >= 26; };

/** What the portal knows that SAP's file does not say: whose network it is (most of its active lines say so; those out of the totals
 *  only when there are no others), and the projects' names. The name that the portal's own lines carry wins, so that an import does
 *  not rename a project; then SAP's, then the portal's. */
export function knownFrom(existing = [], sap = [], projects = []) {
  const projectOf = new Map(), nameOf = new Map();
  for (const p of projects) if (str(p.name)) nameOf.set(normCode(p.code), str(p.name));
  for (const p of sap) if (str(p.description)) nameOf.set(normCode(p.sap_id), str(p.description));
  const votes = new Map();
  for (const r of existing) {
    const n = normNet(r.sap_network), c = normCode(r.sap_project_code);
    if (n && c) { const v = votes.get(n) || {}; votes.set(n, v); v[c] = (v[c] || 0) + (r.sap_deleted || r.not_in_sheet_since ? 1e-6 : 1); }
    if (c && r.sap_project_name) nameOf.set(c, r.sap_project_name);
  }
  for (const [n, v] of votes) projectOf.set(n, Object.entries(v).sort((a, b) => b[1] - a[1])[0][0]);
  return { projectOf, nameOf };
}

/* rows = the sheet as arrays (first row may be anything above the heading row).
   known = knownFrom(…) plus choices: { network: project ID or SKIP }, the PMO's answer for a network that the portal does not know,
   or another project for one that it has wrong. A project ID written on the line comes before both; the other lines of its network
   take it only when the portal does not know the network, so that one typed slip moves one line and not hundreds.
   remembered = the networks whose project came from the portal or from a choice. covers = what the list was made for: its networks,
   and the project IDs of lines without one. moved = the networks that a choice takes from the project the portal had.
   Returns { lines, deletedKeys, networks, skipped, types, codes, covers, moved, absent, lacks, newest, remembered, fiscalYears,
   headerRow } or { error, headed: it has the heading row of an ME2J list }. */
export function readMe2j(rows, fileName = "SAP sheet", { projectOf = new Map(), nameOf = new Map(), choices = {} } = {}) {
  const hi = rows.slice(0, 10).findIndex(r => Array.isArray(r) && r.some(isPo) && r.some(c => key(c) === key(NEED.text)));
  if (hi < 0) return { error: "This does not look like an SAP ME2J export: no heading row with “Purchasing Document” and “Short Text” was found." };
  const head = rows[hi], body = rows.slice(hi + 1), stop = (error) => ({ error, headed: true });
  // The ME2J columns end at the first empty heading; anything after a gap (e.g. a separate project list) is ignored.
  let end = head.findIndex((c, i) => i > 0 && blank(c));
  if (end < 0) end = head.length;
  const H = head.slice(0, end).map(c => String(c ?? "").trim());
  const all = (name) => H.map((h, i) => key(h) === key(name) ? i : -1).filter(i => i >= 0);
  const col = {};
  for (const [k, name] of Object.entries({ ...NEED, ...OPTIONAL })) col[k] = all(name)[0] ?? -1;
  // ME2J has some headings twice. The order item is the "Item" column with more different values (the other one is always 0);
  // either "WBS element" may hold the project ID, and either flag may say that SAP deleted the line.
  const items = all(NEED.item), wbsCols = all(OPTIONAL.wbs), delCols = all(NEED.del);
  if (items.length > 1) col.item = items.map(i => [i, new Set(body.map(r => r?.[i])).size]).sort((a, b) => b[1] - a[1])[0][0];
  const missing = Object.keys(NEED).filter(k => col[k] < 0);
  if (!wbsCols.length && col.network < 0) missing.push("network");
  // A column that is there, but behind one without a heading (only in a list that somebody has changed in Excel).
  const behind = (keys) => keys.some(k => head.slice(end + 1).some(c => key(c) === key(NEED[k] || OPTIONAL[k])))
    ? stop(`Column ${letter(end)} of this list has no heading, so the columns after it are not read. Delete that empty column, or export the list from SAP again.`) : null;
  if (missing.length) return behind(missing) || stop(`SAP's list lacks the column${missing.length > 1 ? "s" : ""} ${missing.map(k => `“${NEED[k] || OPTIONAL[k]}”${k === "del" ? " (of the item)" : ""}`).join(", ")}. Add ${missing.length > 1 ? "them" : "it"} to the ME2J layout and export the list again.`);

  // Headings repeated in ME2J get " (2)" in the stored SAP row, as in the first load.
  const seen = {};
  const rawNames = H.map(h => { seen[h] = (seen[h] || 0) + 1; return seen[h] > 1 ? `${h} (${seen[h]})` : h; });
  const at = (r, k) => col[k] >= 0 ? r[col[k]] : null, written = (r) => wbsCols.map(i => idIn(r[i])).find(Boolean);
  const told = new Map();                // network the portal does not know → the project ID that the file itself writes beside it
  for (const r of body) if (Array.isArray(r)) { const c = written(r), n = normNet(at(r, "network")); if (c && n && !told.has(n) && !projectOf.has(n)) told.set(n, c); }
  let unread = null;

  const byKey = new Map(), deletedKeys = new Map(), skipped = { waiting: 0, leftOut: 0, noProject: 0, older: 0, duplicate: 0, deletedUnknown: 0 };
  const fiscalYears = new Set(), types = new Set(), codes = new Set(), covers = new Set(), moved = new Map(), networks = new Map(), remembered = new Set();
  let newest = null;
  body.forEach((r, j) => {
    if (!Array.isArray(r)) return;
    const po = str(at(r, "po"));
    if (!po || isPo(po)) return;         // an empty row, or the headings of a second list pasted below the first
    const odd = (k, as) => { unread ||= { row: hi + 2 + j, head: H[col[k]], value: at(r, k), as }; return 0; };
    const fig = (k) => { const n = num(at(r, k)); return Number.isNaN(n) ? odd(k, "number") : n; };
    const item = (str(at(r, "item")) || "0").replace(/^0+(?=\d)/, ""), type = str(at(r, "type")), net = normNet(at(r, "network"));
    const gone = delCols.some(i => str(r[i]) === "L"), qty = fig("qty"), price = fig("price"), cur = str(at(r, "cur")) || "PKR";
    const total = blank(at(r, "total")) ? cents(qty * price / (fig("per") || 1)) : fig("total");
    const own = written(r) || told.get(net), choice = choices[net];
    const code = own || (choice && choice !== SKIP ? normCode(choice) : projectOf.get(net)) || null;
    if (!own && projectOf.has(net)) { remembered.add(net); if (code !== projectOf.get(net)) moved.set(net, code); }
    else if (!own) {
      // Nobody knows whose network this is: the PMO says so once, the next file finds it in the portal.
      if (!net) { skipped.noProject++; return; }
      const n = networks.get(net) || { net, lines: 0, total: 0, foreign: false, texts: [] }, t = str(at(r, "text"));
      networks.set(net, n);
      if (!gone) { n.lines++; if (cur === "PKR") n.total = cents(n.total + total); else n.foreign = true; if (t && n.texts.length < 4 && !n.texts.includes(t)) n.texts.push(t); }
      if (!code) { skipped[gone ? "deletedUnknown" : choice === SKIP ? "leftOut" : "waiting"]++; return; }
    }
    if (!inScope(code)) { skipped.older++; return; }
    const fy = fyOfCode(code), day = isoDay(at(r, "date")), k = `${po}/${item}`;
    if (!day && !blank(at(r, "date"))) odd("date", "date");
    fiscalYears.add(fy); codes.add(code); covers.add(net || code); if (type) types.add(type); if (day && day > (newest || "")) newest = day;
    if (gone) { deletedKeys.set(k, { po_number: po, po_item: item, fiscal_year: fy, sap_project_code: code, description: str(at(r, "text")) }); return; }
    if (byKey.has(k)) skipped.duplicate++;
    const sup = str(at(r, "supplier")) || "";
    const sm = /^(\d+)\s+(.*)$/.exec(sup);
    const raw = {};
    rawNames.forEach((n, i) => { const v = r[i]; if (!blank(v)) raw[n] = col.date === i ? (isoDay(v) || v) : v; });
    byKey.set(k, {
      po_number: po, po_item: item, fiscal_year: fy,
      sap_project_code: code, sap_project_name: str(at(r, "name")) || nameOf.get(code) || null, sap_network: net || null,
      po_date: day, po_type: type, purchasing_group: str(at(r, "group")),
      supplier_code: sm ? sm[1] : null, supplier_name: (sm ? sm[2].trim() : sup) || null,
      material: str(at(r, "material")), description: str(at(r, "text")) || "(no text in SAP)", material_group: str(at(r, "mg")),
      is_service: str(at(r, "cat")) === "D", plant: str(at(r, "plant")), profit_center: str(at(r, "store")),
      qty, unit: str(at(r, "unit")), net_price: price, total,
      currency: cur,
      open_qty: fig("openQty"), open_value: fig("openVal"),
      to_invoice_qty: fig("invQty"), to_invoice_value: fig("invVal"),
      raw, source: `${fileName} row ${hi + 2 + j}`,
    });
  });
  if (unread) return stop(`Row ${unread.row} has “${unread.value}” under “${unread.head}”, which cannot be read as a ${unread.as}. Export the list from SAP as an Excel file (.xlsx) and choose that one.`);
  // A line that is both active and flagged deleted in the same sheet counts as active.
  for (const k of byKey.keys()) deletedKeys.delete(k);
  // Networks with nothing but deleted lines need no answer.
  const asked = [...networks.values()].filter(n => n.lines).sort((a, b) => b.total - a.total);
  if (!byKey.size && !deletedKeys.size && !asked.length) return skipped.noProject && col.network < 0 && behind(["network"]) || stop(skipped.noProject
    ? "No line of this list names a project: the columns “Network” and “WBS element” are empty. Add “Network” to the ME2J layout and export the list again."
    : "The list has no purchase orders of projects from FY 25-26 on.");
  const lacks = Object.keys(FIELDS).filter(k => col[k] < 0);
  return { lines: [...byKey.values()], deletedKeys, networks: asked, skipped, types, codes, covers, moved, newest, remembered, fiscalYears: [...fiscalYears].sort(), headerRow: hi + 1,
    absent: lacks.flatMap(k => FIELDS[k]), lacks: lacks.map(k => OPTIONAL[k]) };
}

/** For a network nobody knows: the one project without purchases in the portal whose purchases in SAP come to the same amount.
 *  Two candidates, or two networks for one project: no suggestion. → { network: project ID } */
export function suggestNetworks(networks, sap, projectOf) {
  const taken = new Set(projectOf.values()), out = {}, times = {};
  const free = sap.map(p => ({ code: normCode(p.sap_id), cost: p.removed ? 0 : costOf(p) })).filter(p => p.cost > 0 && inScope(p.code) && !taken.has(p.code));
  for (const n of networks) {
    const hit = !n.foreign && n.total > 0 ? free.filter(p => Math.abs(p.cost - n.total) <= 3) : [];      // 3 rupees: rounding
    if (hit.length === 1) { out[n.net] = hit[0].code; times[hit[0].code] = (times[hit[0].code] || 0) + 1; }
  }
  for (const k of Object.keys(out)) if (times[out[k]] > 1) delete out[k];
  return out;
}

/** The project IDs to run ME2J with (PMO, 25 Nov 2026): this year's projects with budget released, past projects still open,
 *  and finished ones that are not finished in the inventory: items or invoices still to come, or SAP shows more purchases than
 *  the inventory holds (a project closed between two imports). → [{ code, name, why: "year" | "past" | "arriving" }] */
export function sapIds({ projects = [], past = [], sap = [], rows = [] }) {
  const out = new Map(), held = new Map(), active = rows.filter(r => !r.sap_deleted && !r.not_in_sheet_since);
  const put = (code, name, why) => { const c = normCode(code); if (inScope(c) && !out.has(c)) out.set(c, { code: c, name: name || c, why }); };
  projects.filter(p => Number(p.amount_released) > 0).forEach(p => put(p.code, p.name, "year"));
  past.filter(p => p.status !== "closed").forEach(p => put(p.code, p.name, "past"));
  active.forEach(r => {
    const c = normCode(r.sap_project_code), h = held.get(c) || { name: r.sap_project_name, total: 0 }; held.set(c, h);
    if (r.currency === "PKR") h.total += Number(r.total || 0); else h.foreign = true;
    if (r.delivery_status !== "delivered" || Number(r.to_invoice_value) > 0) put(c, r.sap_project_name, "arriving");
  });
  sap.forEach(p => { const h = held.get(normCode(p.sap_id)); if (h && !h.foreign && !p.removed && costOf(p) > h.total + 3) put(p.sap_id, h.name, "arriving"); });
  return [...out.values()].sort((a, b) => a.code < b.code ? -1 : 1);
}

/** How the file fits that list: how many of its projects it holds, and those it lacks although SAP has costs for them. */
export function coverage(ids, read, sap) {
  const cost = new Map(sap.filter(p => !p.removed).map(p => [normCode(p.sap_id), costOf(p)])), out = { of: ids.length, here: 0, lacking: [] };
  for (const x of ids) { if (read.codes.has(x.code)) out.here++; else if (cost.get(x.code) > 0) out.lacking.push({ ...x, cost: cost.get(x.code) }); }
  out.lacking.sort((a, b) => b.cost - a.cost);
  return out;
}

// Fields compared to decide "changed" (what the page shows or totals).
export const COMPARE = {
  fiscal_year: "Fiscal year", sap_project_code: "Project code", sap_project_name: "Project name", project_id: "Portal project",
  past_project_id: "Past project", po_date: "PO date", po_type: "PO type", supplier_name: "Supplier", supplier_code: "Supplier code",
  material: "Material", description: "Description", material_group: "Material group", is_service: "Goods / service",
  plant: "Plant", profit_center: "Storage location", qty: "Quantity", unit: "Unit", net_price: "Net price", total: "Total",
  currency: "Currency", open_qty: "Still to be delivered (qty)", open_value: "Still to be delivered (value)",
  to_invoice_qty: "Still to be invoiced (qty)", to_invoice_value: "Still to be invoiced (value)",
  sap_network: "Network", purchasing_group: "Purchasing group",
};
const NUMS = new Set(["qty", "net_price", "total", "open_qty", "open_value", "to_invoice_qty", "to_invoice_value"]);
const same = (k, a, b) => NUMS.has(k) ? Math.abs(Number(a || 0) - Number(b || 0)) < 0.005
  : k === "is_service" ? !!a === !!b : (blank(a) ? null : String(a)) === (blank(b) ? null : String(b));

/* existing = inventory_items rows (id, po_number, po_item, sap_deleted, not_in_sheet_since + COMPARE fields).
   projects / past = [{id, code}] to link a line to the portal by its SAP project code (codes used once only). */
export function planImport(read, existing, projects = [], past = []) {
  const idx = (list) => {
    const m = new Map(), dup = new Set();
    list.forEach(p => { const c = normCode(p.code); if (!CODE_RE.test(c)) return; if (m.has(c)) dup.add(c); m.set(c, p.id); });
    dup.forEach(c => m.delete(c));
    return m;
  };
  const fyIdx = idx(projects), pastIdx = idx(past);
  const have = new Map(existing.map(r => [`${r.po_number}/${r.po_item}`, r]));
  const out = { add: [], update: [], unchanged: 0, markDeleted: [], markMissing: [], moved: [], otherType: [], stillMissing: 0, leftOut: 0 };
  const inSheet = new Set();
  for (const l of read.lines) {
    const k = `${l.po_number}/${l.po_item}`;
    inSheet.add(k);
    const cur = have.get(k);
    // A code the portal cannot match keeps the line's earlier link (so a failed project lookup never unlinks lines).
    const keep = cur && cur.sap_project_code === l.sap_project_code;
    const row = { ...l, project_id: fyIdx.get(l.sap_project_code) || (keep ? cur.project_id : null) || null,
      past_project_id: pastIdx.get(l.sap_project_code) || (keep ? cur.past_project_id : null) || null,
      sap_deleted: false, not_in_sheet_since: null };
    if (!cur) { out.add.push(row); continue; }
    read.absent.forEach(f => { row[f] = cur[f]; });
    const changes = Object.keys(COMPARE).filter(f => !same(f, cur[f], row[f])).map(f => ({ field: f, from: cur[f], to: row[f] }));
    const back = cur.sap_deleted ? "deleted" : cur.not_in_sheet_since ? "missing" : null;
    if (changes.length || back) out.update.push({ row, cur, changes, back });
    else out.unchanged++;
  }
  for (const [k, d] of read.deletedKeys) {
    inSheet.add(k);
    const cur = have.get(k);
    if (!cur) out.leftOut++;
    else if (!cur.sap_deleted) out.markDeleted.push(cur);
    else out.unchanged++;
  }
  // Only what the sheet covers (PMO, 29 Oct 2026): an export of some projects never marks the lines of
  // projects it leaves out, so an FY 26-27 export that also carries QIE / Malakand (FY 25-26 codes) does not
  // mark the rest of FY 25-26. A full-year export covers every project, so it still finds every missing line.
  // The line's own network decides, not its project: a network given to the wrong project must not touch that project's lines.
  // Nor lines of an order type it does not hold (ME2J run for one document type only, as on 1 Jan 2027).
  const held = (r) => { const n = normNet(r.sap_network); return n ? read.covers.has(n) || read.covers.has(r.sap_project_code) : read.codes.has(r.sap_project_code); };
  const covered = (r) => held(r) && (!r.po_type || !read.types.size || read.types.has(r.po_type));
  for (const r of existing) {
    const k = `${r.po_number}/${r.po_item}`, to = read.moved.get(normNet(r.sap_network));
    // A corrected network takes its other lines along, those that the file does not hold; else they would vote it back.
    if (to && to !== r.sap_project_code && !read.lines.some(l => l.po_number === r.po_number && l.po_item === r.po_item)) {
      const as = read.lines.find(l => l.sap_project_code === to), row = { sap_project_code: to, sap_project_name: as?.sap_project_name || null, fiscal_year: fyOfCode(to),
        project_id: fyIdx.get(to) || null, past_project_id: pastIdx.get(to) || null };
      out.moved.push({ row: { ...r, ...row }, cur: r, set: row, back: null, changes: Object.keys(row).filter(f => !same(f, r[f], row[f])).map(f => ({ field: f, from: r[f], to: row[f] })) });
    }
    if (inSheet.has(k) || r.sap_deleted || !held(r)) continue;
    if (!covered(r)) { if (!r.not_in_sheet_since) out.otherType.push(r); }
    else if (r.not_in_sheet_since) out.stillMissing++;
    else out.markMissing.push(r);
  }
  // Not one line is marked as deleted, and lines that SAP had deleted come back: the item's "Deletion indicator" is not in the layout.
  out.undeleted = read.deletedKeys.size ? 0 : out.update.filter(u => u.back === "deleted").length;
  // An older file than the last one: the portal has later orders of the same projects, or more items go back to "still to be
  // delivered" than arrive. Saving it would undo what has happened since.
  const open = out.update.flatMap(u => u.changes.filter(c => c.field === "open_qty")), back = open.filter(c => Number(c.to) > Number(c.from)).length;
  const last = existing.filter(r => covered(r) && !r.sap_deleted && !r.not_in_sheet_since).reduce((m, r) => (r.po_date > m ? r.po_date : m), "");
  const earlier = !!read.newest && last > read.newest;
  out.older = earlier || (back >= 5 && back > open.length - back) ? { newest: read.newest, last: earlier ? last : null, back } : null;
  // Per fiscal year: how many of the portal's active lines of the sheet's projects it would mark (a cut-short export shows up here).
  out.missingShare = read.fiscalYears.map(fy => {
    const active = existing.filter(r => r.fiscal_year === fy && covered(r) && !r.sap_deleted && !r.not_in_sheet_since).length;
    const n = out.markMissing.filter(r => r.fiscal_year === fy).length;
    return { fy, active, missing: n, share: active ? n / active : 0 };
  });
  return out;
}

/** The active lines now, or once the plan is saved. */
export function afterPlan(existing, plan) {
  const k = (r) => `${r.po_number}/${r.po_item}`, m = new Map(existing.filter(r => !r.sap_deleted && !r.not_in_sheet_since).map(r => [k(r), r]));
  if (!plan) return [...m.values()];
  plan.add.forEach(r => m.set(k(r), r)); plan.update.forEach(u => m.set(k(u.row), u.row));
  [...plan.markDeleted, ...plan.markMissing].forEach(r => m.delete(k(r)));
  return [...m.values()];
}
export const sums = (rows) => rows.reduce((t, r) => { t.lines++; if (r.currency === "PKR") { t.total += Number(r.total || 0); t.open += Number(r.open_value || 0); } return t; }, { lines: 0, total: 0, open: 0 });

/** SAP material groups of the new lines that the class rules do not know: [{ group, lines, texts }]. Services need no class. Asked
 *  once: a group left without an answer comes back only when new lines bring it again. */
export function newGroups(lines, rules) {
  const known = rules?.groups || {}, m = new Map();
  for (const l of lines) {
    if (l.is_service || !l.material_group || known[l.material_group]) continue;
    const g = m.get(l.material_group) || { group: l.material_group, lines: 0, texts: [] }; m.set(l.material_group, g);
    g.lines++; if (g.texts.length < 4 && !g.texts.includes(l.description)) g.texts.push(l.description);
  }
  return [...m.values()].sort((a, b) => b.lines - a.lines);
}

/** Profit centres (4 digits in the project ID) that the PMO's list does not hold. Name: from the portal's cost centres ("DBS I-14
 *  Campus (Code:2107000)" names 2107). Site: that of the portal's own projects of it, else the one its name or its store tells,
 *  else the region's. → [{ pc, lines, name, site }], both only suggestions */
export function newCentres(lines, map, costCentres = [], projects = []) {
  const sites = map?.sites || [], m = new Map(), top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0], count = (o, k) => { if (k) o[k] = (o[k] || 0) + 1; };
  for (const l of lines) {
    const pc = centreOf(l.sap_project_code); if (!pc || map?.profit_centres?.[pc]) continue;
    const c = m.get(pc) || { pc, lines: 0, stores: {} }; m.set(pc, c); c.lines++; count(c.stores, l.profit_center);
  }
  return [...m.values()].sort((a, b) => a.pc < b.pc ? -1 : 1).map(({ pc, lines: n, stores }) => {
    const named = costCentres.map(x => /^(.*?)\s*\(Code:\s*(\d{4})(\d{3})\)/i.exec(x?.name || "")).filter(x => x?.[2] === pc).sort((a, b) => a[3] < b[3] ? -1 : 1)[0];
    const name = named ? named[1].trim() : "", campus = {}; projects.forEach(p => { if (centreOf(p.code) === pc) count(campus, p.campus); });
    const told = sites.filter(x => name.toLowerCase().includes(x.toLowerCase()));
    return { pc, lines: n, name, site: [top(campus), told.length === 1 ? told[0] : null, map?.stores?.[top(stores)], { 12: "Lahore", 13: "Malakand" }[pc.slice(0, 2)]].find(x => sites.includes(x)) || "" };
  });
}
