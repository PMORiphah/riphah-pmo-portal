// Portfolio demo: the documents a visitor uploads are never sent anywhere, so the demo's readers do not read them. They answer
// with an example reading that fits the project: things such a project buys, at believable prices, with figures that add up, and a
// line that says it is an example. The same document always gets the same reading. Pure: rows in, a reading out.
import { cleanCs, cleanEmail } from "../../supabase/functions/pr-cs-extract/clean.ts";
import { cleanReading } from "../../supabase/functions/pcr-extract/clean.ts";
import { isItem } from "./demoTriggers.js";

export const EXAMPLE_MODEL = "example";
export const EXAMPLE_LINE = "Example reading: in this demo the document stays in your browser and is not read. In your own portal the figures come from the document itself.";

// What a project of this kind buys: [item, unit, usual price]. The first theme whose words are in the name is used.
const THEMES = [
  [/water|filtrat|plumb|\bpumps?\b|drain/i, [["Water treatment unit, 2,000 litres an hour", "no.", 685000], ["Stainless steel storage tank", "no.", 142000], ["Water cooler with chiller", "no.", 128000], ["Pressure pump", "no.", 76000], ["Copper and PVC piping, laid", "m", 2400]]],
  [/dental|radiograph|imaging|x-?ray|ultrasound/i, [["Digital radiography unit", "no.", 2850000], ["Imaging workstation with software", "no.", 465000], ["Lead lined door and shielding", "set", 540000], ["Phosphor plate set", "set", 96000], ["Lead apron and collar", "set", 38500]]],
  [/security|access control|\bfire\b|alarm|safety|gate|surveillance/i, [["Network camera, outdoor", "no.", 64000], ["Video recorder, 64 channels", "no.", 385000], ["Access control reader with lock", "no.", 92000], ["Smoke detector, addressable", "no.", 14500], ["Control panel", "no.", 295000]]],
  [/skill|simulat|manikin|anatom/i, [["Patient simulator with monitoring trainer", "set", 2450000], ["Adult airway management trainer", "no.", 285000], ["Injection and cannulation arm", "no.", 96000], ["Examination couch", "no.", 74000], ["Procedure trolley, stainless steel", "no.", 42000]]],
  [/laborator|\blabs?\b|microscop|patholog|chemis|physics|biolog/i, [["Trinocular microscope with camera", "no.", 465000], ["Laboratory centrifuge", "no.", 312000], ["Laminar flow cabinet", "no.", 890000], ["Laboratory bench with service rail", "no.", 128000], ["Digital analytical balance", "no.", 146000]]],
  [/switch|network|wi-?fi|server|firewall|data ?cent|comput|software|smart board|audio|video|camera|cctv|digital|library|automation/i, [["Managed switch, 48 ports", "no.", 415000], ["Desktop computer with monitor", "no.", 168000], ["Interactive display, 75 inch", "no.", 540000], ["Wireless access point", "no.", 58000], ["Structured cabling with testing", "point", 7800]]],
  [/solar|electric|generator|\bups\b|light|power|energy/i, [["Solar panel, 580 W", "no.", 24500], ["Hybrid inverter, 50 kW", "no.", 1180000], ["LED floodlight, 400 W", "no.", 61000], ["Distribution board with protection", "no.", 268000], ["Copper cable, four core", "m", 3900]]],
  [/icu|ward|hospital|dental|pharmac|theatre|clinic|patient|laundry|medical|health/i, [["Patient monitor, five parameters", "no.", 585000], ["Electric patient bed", "no.", 392000], ["Infusion pump", "no.", 148000], ["Medical supply unit, wall mounted", "no.", 236000], ["Medicine cabinet with lock", "no.", 88000]]],
  [/chiller|air ?condition|hvac|ventilat|cool/i, [["Air handling unit", "no.", 1650000], ["Inverter air conditioner, two tons", "no.", 246000], ["Insulated copper piping", "m", 5200], ["Ducting with insulation", "sq m", 6400], ["Room thermostat", "no.", 18500]]],
  [/kitchen|cafeteria|canteen|kiosk/i, [["Cooking range, four burners", "no.", 385000], ["Upright cold storage cabinet", "no.", 468000], ["Exhaust hood with fan", "no.", 295000], ["Stainless steel work table", "no.", 84000], ["Serving counter with glass front", "no.", 210000]]],
  [/furnitur|lounge|office|classroom|lecture|seminar|hall/i, [["Lecture hall seating, folding", "seat", 28500], ["Desk with drawer unit", "no.", 54000], ["Task chair", "no.", 31500], ["Conference table, 12 seats", "no.", 236000], ["Storage cabinet with lock", "no.", 47000]]],
  [/washroom|renovat|construct|building|floor|block|hostel|road|parking|roof|paint|works/i, [["Porcelain floor tiles, laid", "sq m", 5600], ["Wall painting, three coats", "sq m", 640], ["Aluminium windows with double glazing", "sq m", 34500], ["Sanitary fittings, complete", "set", 78000], ["Gypsum ceiling", "sq m", 3400]]],
  [/./, [["Main equipment as specified", "set", 1250000], ["Accessories and spare parts", "set", 145000], ["Mounting and support frame", "no.", 62000], ["Control unit", "no.", 218000], ["Safety equipment", "set", 54000]]],
];
const itemsFor = (name) => THEMES.find(([re]) => re.test(String(name || "")))[1];

/** A whole number from a text, always the same for the same text. */
export const seedOf = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const step = (n) => (n >= 1e6 ? 5000 : n >= 1e5 ? 1000 : n >= 1e4 ? 500 : n >= 1000 ? 50 : 10);
const near = (n) => Math.max(step(n), Math.round(n / step(n)) * step(n));

/** Lines at their usual prices that add up to `total` exactly; the last one (installation) takes up the rest. */
function linesFor(name, total, count, last = "Delivery, installation and training") {
  const all = itemsFor(name).filter(([, , p]) => p < total * 0.62), from = all.length ? seedOf(name) % all.length : 0, out = [];
  const picked = Array.from({ length: Math.min(count, all.length) }, (_, i) => all[(from + i) % all.length]);
  // Dearer things take the larger share, so nobody buys a hundred of the small ones.
  const goods = total * 0.92, weight = (p) => p ** 0.72, all_w = picked.reduce((s, [, , p]) => s + weight(p), 0);
  for (const [item, unit, price] of picked) {
    const share = goods * weight(price) / all_w, qty = Math.max(1, Math.round(share / price)), unit_cost = near(Math.min(price * 1.12, Math.max(price * 0.88, share / qty)));
    if (out.reduce((s, l) => s + l.total, 0) + qty * unit_cost < total * 0.97) out.push({ item, qty, unit, unit_cost, total: qty * unit_cost });
  }
  const rest = Math.round((total - out.reduce((s, l) => s + l.total, 0)) * 100) / 100;
  if (rest > 0) {
    // A large rest goes into one more unit of the first line's kind of thing rather than into a huge installation fee.
    if (out.length && rest > total * 0.2) { const l = out[0], more = Math.floor((rest - total * 0.06) / l.unit_cost); if (more > 0) { l.qty += more; l.total = l.qty * l.unit_cost; } }
    const left = Math.round((total - out.reduce((s, l) => s + l.total, 0)) * 100) / 100;
    if (left > 0) out.push({ item: out.length ? last : "Additional items, delivered and installed", qty: 1, unit: "job", unit_cost: left, total: left });
  }
  return out;
}

/** The comparative statement of a purchase requisition: the project's own deliverables when it has some, three suppliers, the lowest one chosen. */
export function exampleCs({ doc, task, project, deliverables = [], suppliers = [], today }) {
  const seed = seedOf(doc.task_id), words = new Set(String(task?.title || "").toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3 && !["pending", "purchase", "project"].includes(w)));
  const own = deliverables.filter((d) => d.confirmed && !d.superseded && isItem(d.title) && Number(d.total) > 0);
  const named = own.filter((d) => d.title.toLowerCase().split(/[^a-z]+/).some((w) => words.has(w) && !String(project?.name || "").toLowerCase().includes(w)));
  const waiting = own.filter((d) => !["delivered", "installed", "handed_over"].includes(d.status));
  const chosen = (named.length ? named : waiting.length ? waiting : own).slice(0, 3);
  const items = chosen.length
    ? chosen.map((d) => { const total = Number(d.revised_total ?? d.total), qty = Number(d.revised_qty ?? d.qty) || 1; return { name: d.revised_title || d.title, qty, unit: d.revised_unit || d.unit || "no.", unit_price: Math.round(total / qty * 100) / 100, amount: total }; })
    : linesFor(`${task?.title || ""} ${project?.name || ""}`, near(Math.min(4200000, Math.max(180000, (Number(project?.bac ?? project?.approved_amount) || 2400000) * 0.12))), 3)
        .map((l) => ({ name: l.item, qty: l.qty, unit: l.unit, unit_price: l.unit_cost, amount: l.total }));
  const total = Math.round(items.reduce((s, i) => s + i.amount, 0) * 100) / 100;
  const pool = suppliers.length >= 3 ? suppliers : ["Summit Electrical Works", "Crescent Medical Supplies", "Meridian Lab Equipment"];
  const three = [0, 1, 2].map((i) => pool[(seed + i * (1 + seed % 3)) % pool.length]);
  const names = new Set(three).size === 3 ? three : pool.slice(0, 3);
  const vendors = names.map((name, i) => ({ name, total: i ? near(total * (1 + (i === 1 ? 0.045 : 0.092) + (seed % 7) / 1000)) : total, approved: i === 0, note: null }));
  const out = cleanCs({ cs_date: today, cs_number: `CS-${String(today).slice(0, 4)}-${100 + seed % 800}`, subject: `${task?.title || "Purchase requisition"}`, items: items.map((x) => ({ ...x, vendor: null })), vendors, approved_vendor: names[0], currency: "PKR", total_amount: total });
  out.reading.checks.push(EXAMPLE_LINE);
  return out;
}

/** The "PR released" e-mail of a purchase requisition. */
export function exampleMail({ doc, task, project, amount, to, today }) {
  const seed = seedOf(doc.task_id), number = `13000${String(10000 + seed % 89999)}`, name = project?.name || task?.title || "the purchase requisition";
  const out = cleanEmail({ sent_date: today, sent_time: `${String(9 + seed % 7).padStart(2, "0")}:${String(5 + seed % 50).padStart(2, "0")}`, from: "Procurement Office", to: to || "Project Management Office",
    subject: `PR ${number} released: ${name}`, pr_number: number, amount: amount ?? null, summary: `The purchase requisition for ${name} has been released. The purchase order can now be placed.` });
  out.reading.checks.push(EXAMPLE_LINE);
  return out;
}

const plusDays = (d, n) => { const x = new Date(`${String(d).slice(0, 10)}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

/** A Project Change Request: about 8% more, for items the project would need, and a later finish. */
export function examplePcr({ att, project, today }) {
  const base = Number(project.bac) || Number(project.df_recommended_amount) || 5000000, more = near(base * 0.08), end = project.end_date || plusDays(today, 120);
  const out = cleanReading({ pcr_date: plusDays(today, -(2 + seedOf(att.id) % 5)), form_project_id: project.code, form_project_name: project.name, strategic_unit: project.campus,
    change_name: "Additional items and a later finish", pcr_label: "Project Change Request",
    problem: "The approved list does not cover everything the space needs once it is in use.",
    description: "Add the items listed below and move the planned finish by six weeks, so that they are delivered and tested together with the rest.",
    justification: "Buying the items now avoids a second round of procurement and a second interruption of the work.",
    impact: `The budget rises by 8% and the planned finish moves to ${new Date(plusDays(end, 42) + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}. The scope already approved does not change.`,
    change_types: ["budget", "scope", "schedule"], currency: "PKR", baseline_cost: base, additional_cost: more, revised_cost: base + more,
    start_date: project.start_date || null, finish_date: plusDays(end, 42), deliverables: linesFor(project.name, more, 2),
    approvals: [{ role: "Project Manager", status: "signed" }, { role: "Head of Unit", status: "signed" }, { role: "Finance Director", status: "pending" }] });
  out.checks.push(EXAMPLE_LINE);
  return out;
}

/** The item list of a project charter, adding up to the project's budget. */
export function exampleCharter({ project }) {
  const total = Number(project.df_recommended_amount) || Number(project.bac) || 3000000;
  return linesFor(project.name, total, 5).map((l) => ({ title: l.item, qty: l.qty, unit: l.unit, unit_cost: l.unit_cost, total: l.total }));
}
