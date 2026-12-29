// Portfolio demo: a sample file for visitors who have none of their own. "Import SAP sheet" on the Inventory page reads an SAP export of
// purchase orders. This makes such a sheet from the lines the page holds now: the same orders, three new ones, three deliveries since the
// last import and one line that SAP has deleted, so that the preview has something to show. Amounts are in the visitor's currency, like
// everything the page reads and saves.
import { CURRENCIES } from "./demoWords.js";

const HEAD = ["Purchasing Document", "Item", "Purchasing Doc. Type", "Purchasing Group", "Document Date", "Supplier/Supplying Plant", "Material", "Short Text",
  "Material Group", "Deletion Indicator", "Item Category", "Plant", "Storage Location", "Order Quantity", "Order Unit", "Net Price", "Currency",
  "Still to be delivered (qty)", "Still to be delivered (value)", "Still to be invoiced (qty)", "Still to be invoiced (val.)", "WBS Element", "Total", "Project Name", "Network"];
const NEW = [
  ["EU.271020-04", "PATCH CORD CAT6A 2M", 120, 700, "2026-10-13"],
  ["EU.271030-02", "DESK LAMP LED READING", 40, 1500, "2026-10-14"],
  ["ET.273010-05", "WALL ARM MONITOR MOUNT", 12, 6000, "2026-10-14"],
];
const row = (r, over = {}) => { const x = { ...r, ...over };
  return [x.po_number, x.po_item, x.po_type, x.purchasing_group, x.po_date, [x.supplier_code, x.supplier_name].filter(Boolean).join(" "), x.material, x.description,
    x.material_group, x.del || null, x.is_service ? "D" : null, x.plant, x.profit_center, x.qty, x.unit, x.net_price, x.currency,
    x.open_qty, x.open_value, x.to_invoice_qty, x.to_invoice_value, x.sap_project_code, x.total, x.sap_project_name, x.sap_network]; };

async function sapSheet() {
  const r = await fetch("https://api.demo.invalid/rest/v1/inventory_items?select=*&sap_deleted=is.false&not_in_sheet_since=is.null&order=po_number,po_item");
  const all = await r.json(), lines = all.filter((x) => x.fiscal_year === "FY 26-27");
  if (!lines.length) return null;
  const rate = (CURRENCIES[window.__DEMO_BRAND__?.currency] || CURRENCIES.USD).rate, has = new Set(all.map((x) => x.po_number)), top = Math.max(...all.map((x) => Number(x.po_number) || 0));
  const open = lines.filter((x) => Number(x.open_qty) > 0 && !x.is_service).sort((a, b) => a.total - b.total), came = new Map(), gone = open[0];
  for (const x of open.slice(1)) if (came.size < 3 && ![...came.values()].includes(x.sap_project_code)) came.set(x.id, x.sap_project_code);
  const rows = lines.map((x) => row(x, x === gone ? { del: "L" } : came.has(x.id) ? { open_qty: 0, open_value: 0 } : {}));
  NEW.forEach(([code, text, qty, price, day], i) => {
    const like = lines.filter((x) => x.sap_project_code === code && !x.is_service).pop();
    if (!like) return;
    const po = String(top + 11 + i * 13), each = Math.round(price / rate * 100) / 100, total = Math.round(each * qty * 100) / 100;
    if (!has.has(po)) rows.push(row(like, { po_number: po, po_item: "10", po_date: day, description: text, material: null, unit: "NOS", qty, net_price: each, total, open_qty: qty, open_value: total, to_invoice_qty: qty, to_invoice_value: total }));
  });
  const X = await import("xlsx"), book = X.utils.book_new();
  X.utils.book_append_sheet(book, X.utils.aoa_to_sheet([HEAD, ...rows]), "SAP");
  return new File([X.write(book, { type: "array", bookType: "xlsx" })], "SAP purchase orders, sample.xlsx", { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

window.__DEMO_SAMPLES__ = { sapSheet };
