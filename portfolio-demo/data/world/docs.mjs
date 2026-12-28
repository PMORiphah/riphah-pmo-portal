// The invented world: what stands in every document. Each function returns { spec, reading }: the spec is drawn as a PDF by
// assets.mjs (pages of simple blocks), the reading is what the assistant says it found, with the page. gen.mjs checks that every
// fact of a reading really stands on the page it names, so the two can never drift apart.
import { DIRECTOR, UNIT_HEAD, TEAM } from "./people.mjs";
export const pk = (n) => Math.round(n).toLocaleString("en-US");
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const dmy = (iso) => { const [y, m, d] = iso.slice(0, 10).split("-"); return `${Number(d)} ${MON[m - 1]} ${y}`; };
export const dm = (iso) => { const [y, m, d] = iso.slice(0, 10).split("-"); return `${Number(d)} ${MON[m - 1].slice(0, 3)} ${y}`; };
export const monthsDays = (a, b) => { let [y, m, d] = a.split("-").map(Number); const E = Date.parse(b + "T00:00:00Z"); let n = 0;
  for (;;) { const t = Date.UTC(y, m - 1 + n + 1, d); if (t > E) break; n++; }
  const rest = Math.round((E - Date.UTC(y, m - 1 + n, d)) / 864e5); return [n ? `${n} month${n === 1 ? "" : "s"}` : "", rest ? `${rest} day${rest === 1 ? "" : "s"}` : ""].filter(Boolean).join(" "); };
export const total = (items) => items.reduce((s, i) => s + i.total, 0);
const fact = (label, value, page = 1) => ({ label, value: String(value), page });
const OFFICE = "THE UNIVERSITY", PMO_ORG = "PROJECT MANAGEMENT OFFICE";
const costTable = (items, title = "Total (PKR)") => ({ k: "t", cols: [["#", 22, "l"], ["Item", 232, "l"], ["Qty", 40, "r"], ["Unit", 40, "l"], ["Unit cost (PKR)", 90, "r"], [title, 91, "r"]],
  rows: items.map((it, i) => [String(it.n ?? i + 1), it.description, pk(it.qty), it.unit, pk(it.unit_cost), pk(it.total)]) });

/* ── The proposal itself, as the proposal portal prints it ─────────────── */
export function charter(f, p, items, extra = {}) {
  const g = extra.grand ?? total(items), prefix = f.no.replace("PDD-", "");
  const spec = { style: "form", org: OFFICE, dept: "PROJECT PROPOSAL PORTAL", title: "Project Definition Document", sub: `${f.no}  |  ${p.name}`, pages: [[
    { k: "kv", cols: 3, rows: [["Project", p.name], ["Campus / site", f.campus], ["Budget", f.type || "Budgeted"], ["Submitted by", p.pm || "Campus office"], ["Cost centre", p.cc], ["Submitted", dm(f.first || f.received)], ["Planned start", dm(p.start)], ["Planned finish", dm(p.end)], ["Grand total", `PKR ${pk(g)}`]] },
    { k: "h", t: "Problem" }, { k: "p", t: f.problem }, { k: "h", t: "Opportunity" }, { k: "p", t: f.opportunity }, { k: "h", t: "Proposed solution" }, { k: "p", t: f.solution },
    { k: "h", t: "Objectives" }, { k: "p", t: f.objectives }, { k: "h", t: "Success criteria" }, { k: "p", t: f.success }, { k: "h", t: "People affected" }, { k: "p", t: f.stake },
  ], [
    { k: "h", t: "Cost table" }, { ...costTable(items), total: ["Grand total", pk(g)] },
    { k: "h", t: "Risks" }, { k: "t", cols: [["Risk", 405, "l"], ["Impact", 110, "l"]], rows: f.risks.map((r) => [r[0], r[1]]) },
    { k: "h", t: "Technical contact" }, { k: "p", t: f.experts.map((e) => `${e[0]}, ${e[1]}`).join("; ") },
    ...(extra.steps?.length ? [{ k: "h", t: "Decisions so far" }, { k: "t", cols: [["Role", 150, "l"], ["Name", 165, "l"], ["Decision", 110, "l"], ["Date", 90, "r"]], rows: extra.steps.map((s) => [s.role, s.name, s.status, s.when.slice(0, 11)]) }] : []),
  ]] };
  const big = [...items].sort((a, b) => b.total - a.total)[0];
  return { spec, reading: { doc_type: "Project proposal", title: `${p.name}: proposal ${prefix}`,
    summary: `${f.description} ${items.length} cost lines add up to PKR ${pk(total(items))}; the largest is ${lower(big.description)}. Planned from ${dm(p.start)} to ${dm(p.end)}.`,
    facts: [fact("Grand total", `PKR ${pk(g)}`), fact("Planned finish", dm(p.end)), fact("Largest item", `${big.description}: ${pk(big.total)}`, 2), fact("Main risk", f.risks[0][0], 2), fact("Success is measured by", f.success.split(/, | and /)[0].replace(/\.$/, ""))] } };
}
const lower = (s) => /^[A-Z]{2}/.test(s) ? s : (s.charAt(0).toLowerCase() + s.slice(1));

export function deliverables(f, p, items) {
  return { spec: { style: "form", org: OFFICE, dept: "ANNEXURE A", title: "Deliverables", sub: `${f.no}  |  ${p.name}`, pages: [[
    { k: "p", t: "What the project hands over, and how each item is accepted. The project manager and the department sign every line." },
    { k: "t", cols: [["#", 22, "l"], ["Deliverable", 200, "l"], ["Qty", 45, "r"], ["Accepted when", 248, "l"]], rows: items.map((it, i) => [String(i + 1), it.description, `${pk(it.qty)} ${it.unit}`, it.accept || "Delivered, installed and signed off"]) },
    { k: "h", t: "Handover" }, { k: "p", t: `All ${items.length} deliverables are handed over by ${dmy(p.end)}. Manuals, warranty papers and keys go to ${p.head[0]}, ${p.head[1]}. Open points are listed in a snag list and closed within 30 days.` },
    { k: "sign", rows: [["Prepared by", p.pm || "Campus office", dm(f.first || f.received)], ["Agreed by", p.head[0], dm(f.first || f.received)]] },
  ]] }, reading: { doc_type: "Deliverables list", title: `Deliverables of ${p.name}`, summary: `${items.length} deliverables, each with the test that closes it. Everything is handed over by ${dmy(p.end)}; open points must be closed within 30 days.`,
    facts: [fact("Handover by", dmy(p.end)), fact("First test", items[0].accept || "Delivered, installed and signed off"), fact("Snags closed within", "30 days"), fact("Papers and keys go to", p.head[0])] } };
}

export function businessPlan(f, p, items) {
  const g = total(items);
  return { spec: { style: "form", org: OFFICE, dept: "ANNEXURE B", title: "Business plan", sub: `${f.no}  |  ${p.name}`, pages: [[
    { k: "h", t: "Why now" }, { k: "p", t: f.opportunity }, { k: "h", t: "Options considered" },
    { k: "t", cols: [["Option", 215, "l"], ["Result", 300, "l"]], rows: f.plan.options.map((o) => [o[0], o[1]]) },
    { k: "h", t: "What it costs to run" }, { k: "p", t: f.plan.running }, { k: "h", t: "Ready to start" }, { k: "p", t: f.plan.ready },
    { k: "h", t: "What it brings" }, { k: "p", t: f.target }, { k: "note", t: `One-off cost PKR ${pk(g)}, ${f.type === "Non-Budgeted" ? "outside the capital plan" : "inside the capital plan"} of FY 2026-27.` },
  ]] }, reading: { doc_type: "Business plan", title: `Business plan: ${p.name}`, summary: `${f.plan.options.length} options were compared; "${f.plan.options.at(-1)[0]}" was chosen. ${f.plan.running}`,
    facts: [fact("Chosen option", f.plan.options.at(-1)[0]), fact("Running cost", f.plan.running), fact("Ready to start", f.plan.ready), fact("One-off cost", `PKR ${pk(g)}`)] } };
}

export function financials(f, p, items) {
  const g = total(items), save = 6900000;
  return { spec: { style: "form", org: OFFICE, dept: "ANNEXURE C", title: "Financial metrics", sub: `${f.no}  |  ${p.name}`, pages: [[
    { k: "kv", cols: 3, rows: [["One-off cost", `PKR ${pk(g)}`], ["Savings per year", `PKR ${pk(save)}`], ["Pays for itself after", "3 years and 4 months"], ["Units per year", "230,000"], ["Tariff used", "PKR 30 per unit"], ["Life of the panels", "25 years"]] },
    { k: "h", t: "Electricity bill of the campus, PKR million a year" }, { k: "bars", rows: [["Without solar", 25.2, 25.2, "25.2"], ["With phase 1 and 2", 18.3, 25.2, "18.3"]] },
    { k: "h", t: "How the figures were made" }, { k: "p", t: "165 kW on flat, unshaded roofs yield about 1,400 units per kW a year here. The tariff is the average of the last twelve bills. Cleaning (PKR 180,000 a year) is deducted before the payback is worked out; a rise of the tariff is not assumed." },
  ]] }, reading: { doc_type: "Financial metrics", title: "Solar Rooftop Phase 2: what it saves", summary: "The array saves PKR 6,900,000 a year at today's tariff and pays for itself after 3 years and 4 months. A rising tariff is not assumed.",
    facts: [fact("Savings per year", `PKR ${pk(save)}`), fact("Pays for itself after", "3 years and 4 months"), fact("Units per year", "230,000"), fact("Tariff used", "PKR 30 per unit")] } };
}

export function quotation({ vendor, no, date, lines, factor = 1, note, project, site, validity = 60 }) {
  const L = lines.map((it) => { const u = Math.round(it.unit_cost * factor / 500) * 500; return { ...it, unit_cost: u, total: u * it.qty }; }), sumL = total(L);
  return { spec: { style: "vendor", org: vendor, title: "Quotation", sub: `${no}  |  ${dmy(date)}`, pages: [[
    { k: "kv", cols: 2, rows: [["To", "Project Management Office, Central Office"], ["Subject", project], ["Delivery address", site], ["Valid for", `${validity} days`]] },
    { ...costTable(L, "Amount (PKR)"), total: ["Total", pk(sumL)] },
    { k: "h", t: "Terms" }, { k: "ul", rows: [`${note}.`, "30% advance against a bank guarantee, the balance on delivery and acceptance.", "One year of on-site warranty; an engineer on site within two working days.", "Prices include delivery to site and all duties."] },
    { k: "sign", rows: [["For the company", "Sales office", dm(date)]] },
  ]] }, total: sumL, reading: { doc_type: "Quotation", title: `${vendor}: ${project}`, summary: `${vendor} offers ${L.length === 1 ? lower(L[0].description) : `${L.length} items`} for PKR ${pk(sumL)}. ${note}. The offer is valid for ${validity} days from ${dmy(date)}.`,
    facts: [fact("Total", `PKR ${pk(sumL)}`), fact("Quotation no.", no), fact("Valid for", `${validity} days`), fact("Payment", "30% advance against a bank guarantee"), fact("Condition", note)] } };
}

/* ── Bills of quantities and drawings for the renovation proposals ─────── */
export const BOQ = {
  A6: ["Washrooms of Block C, floors 1 to 3", [["Remove old tiles, fittings and pipes", 24, "Room", 21000], ["Drain pipes 110 mm with fittings", 320, "m", 2450], ["Water pipes 20 to 32 mm", 780, "m", 1100], ["Pressure test, drains filmed", 24, "Room", 21000], ["Waterproofing, two coats", 620, "m2", 1200], ["Floor and wall tiles, laid and grouted", 1240, "m2", 1400]], "lines 2 and 3"],
  A2: ["Digital commons, second floor", [["Electrical distribution board", 1, "Set", 640000], ["Power sockets and floor boxes", 84, "No", 14500], ["Data points, category 6A", 96, "No", 12500], ["LED ceiling lights, dimmable", 110, "No", 11500], ["Cable trays above the ceiling", 260, "m", 2000], ["Tests and certificate", 1, "Job", 57000]], "line 4"],
  A9: ["Admissions office and records room", [["Doorway between the two rooms", 1, "Job", 180000], ["Vinyl floor, heavy duty", 210, "m2", 3400], ["LED panels 60 x 60", 38, "No", 7500], ["Paint, two coats", 450, "m2", 380]], "line 3"],
  A1: ["Medical gas and electrical works", [["Oxygen, vacuum and air outlets", 36, "No", 58000], ["Copper pipe, degreased", 480, "m", 2600], ["Zone valve boxes with alarm", 2, "No", 240000], ["Vacuum and air plant connection", 1, "Job", 640000], ["Distribution board", 1, "Set", 520000], ["Power and data points", 42, "No", 9500], ["Pressure test and certificate", 1, "Job", 225000]], "line 7"],
};
export function boq(k, f, p) {
  const [area, rows, line] = BOQ[k], L = rows.map(([description, qty, unit, unit_cost]) => ({ description, qty, unit, unit_cost, total: qty * unit_cost })), t = total(L);
  return { spec: { style: "form", org: OFFICE, dept: "FACILITIES", title: "Bill of quantities", sub: `${p.name}  |  ${area}`, pages: [[ { k: "p", t: "Quantities measured on site by Facilities. Rates are the agreed schedule of rates of FY 2026-27." },
    { ...costTable(L, "Amount (PKR)"), total: ["Total of the measured works", pk(t)] }, { k: "note", t: `This bill is ${line} of the cost table in the proposal. Items bought as complete sets are priced there.` },
    { k: "sign", rows: [["Measured by", "Facilities, quantity survey", dm(f.received)], ["Checked by", "Engr. Saleem Thornbury", dm(f.received)]] } ]] },
    reading: { doc_type: "Bill of quantities", title: `${area}: measured works`, summary: `${L.length} measured items come to PKR ${pk(t)}, the same as ${line} of the cost table. The rates follow the schedule of FY 2026-27.`, facts: [fact("Measured works", `PKR ${pk(t)}`), fact("Largest item", [...L].sort((a, b) => b.total - a.total)[0].description), fact("Rates from", "schedule of rates of FY 2026-27")] } };
}
export const PLAN = {
  A6: ["Block C, typical floor", "BC-03", [[0, 0, 26, 36, "Washroom A", "4 WCs, 3 basins"], [26, 0, 26, 36, "Showers", "4 showers, 2 heaters"], [52, 0, 48, 36, "Bedrooms", "unchanged"], [0, 36, 100, 16, "Corridor", "keeps open during the works"], [0, 52, 26, 40, "Washroom B", "4 WCs, 3 basins"], [26, 52, 26, 40, "Showers", "4 showers, 2 heaters"], [52, 52, 48, 40, "Bedrooms", "unchanged"]], "24.0 m"],
  A2: ["Library, second floor", "DC-02", [[0, 0, 62, 46, "Study pods", "12 pods, 48 seats"], [62, 0, 38, 46, "Collaboration area", "6 screens, 20 seats"], [0, 46, 34, 46, "Quiet zone", "acoustic panels"], [34, 46, 28, 46, "Kiosks and printers", "entrance"], [62, 46, 38, 46, "Stairs and lift", "unchanged"]], "38.5 m"],
  A9: ["Admissions office", "AO-01", [[0, 0, 60, 48, "Waiting area", "40 seats"], [60, 0, 40, 48, "Counters 1 to 6", "new front"], [0, 48, 36, 44, "Private room", "4 seats"], [36, 48, 64, 44, "Back office", "former records room"]], "17.0 m"],
  A1: ["Clinical skills lab", "SL-01", [[0, 0, 39, 48, "Simulation room 1", "2 adult simulators"], [39, 0, 22, 48, "Control room", "recording"], [61, 0, 39, 48, "Simulation room 2", "paediatric simulator"], [0, 48, 42, 44, "Task training", "IV and airway trainers"], [42, 48, 32, 44, "Debriefing", "playback"], [74, 48, 26, 44, "Store", "beds and furniture"]], "28.0 m"],
};
export function layout(k, f, p) {
  const [area, no, rooms, width] = PLAN[k];
  return { spec: { style: "drawing", org: OFFICE, dept: "FACILITIES", title: area, sub: `Drawing ${no}  |  ${p.name}`, pages: [[{ k: "plan", rooms, width, no, date: dm(f.received), scale: "1:100" }]] },
    reading: { doc_type: "Drawing", title: `${area}, drawing ${no}`, summary: `Floor plan at 1:100 with ${rooms.length} areas: ${rooms.slice(0, 3).map((r) => r[4].toLowerCase()).join(", ")} and others. Overall width ${width}.`, facts: [fact("Drawing no.", no), fact("Scale", "1:100"), fact("Overall width", width), fact(rooms[0][4], rooms[0][5])] } };
}

/* ── Change requests (PCR) ─────────────────────────────────────────────── */
export function pcr(c, p) {
  const dl = c.deliverables;
  return { spec: { style: "form", org: OFFICE, dept: PMO_ORG, title: "Project change request", sub: `${c.label}  |  ${p.name}`, pages: [[
    { k: "kv", cols: 3, rows: [["Project ID", p.code], ["Project", p.name], ["Date of the request", dmy(c.date)], ["Strategic unit", p.head[1]], ["Change", c.name], ["Type", c.typesText]] },
    { k: "h", t: "What is wrong with the present plan" }, { k: "p", t: c.problem }, { k: "h", t: "The change" }, { k: "p", t: c.description }, { k: "h", t: "Why it is worth it" }, { k: "p", t: c.justification }, { k: "h", t: "Effect on cost, time and quality" }, { k: "p", t: c.impact },
    { k: "h", t: "Budget (PKR)" }, { k: "t", cols: [["Baseline", 170, "r"], ["Additional", 170, "r"], ["Revised", 175, "r"]], rows: [[pk(c.baseline), pk(c.additional), pk(c.baseline + c.additional)]] },
  ], [
    { k: "h", t: "Deliverables of this change" }, { ...costTable(dl), total: ["Total", pk(total(dl))] },
    { k: "h", t: "Schedule" }, { k: "kv", cols: 3, rows: [["Start of the change", dmy(c.start)], ["Finish", dmy(c.finish)], ["Project finish", c.finishNote]] },
    { k: "h", t: "Approvals" }, { k: "sign", rows: c.approvals.map((a) => [a.label, a.name || "", a.date ? dm(a.date) : null]) },
  ]] }, reading: { doc_type: "Change request (PCR)", title: `${c.label}: ${c.name}`, summary: `${c.summary}`,
    facts: [fact("Baseline", `PKR ${pk(c.baseline)}`), fact("Additional", `PKR ${pk(c.additional)}`), fact("Revised", `PKR ${pk(c.baseline + c.additional)}`), fact("New item", dl[0].description, 2), fact("Finish", dmy(c.finish), 2)] } };
}

/* ── Letters, notes and certificates in the project folders ────────────── */
export function award({ vendor, date, ref, items, project, code, site, by, manager }) {
  const t = total(items);
  return { spec: { style: "office", org: OFFICE, dept: PMO_ORG, title: "Letter of award", sub: `${ref}  |  ${dmy(date)}`, pages: [[
    { k: "p", t: `To: ${vendor}`, b: true }, { k: "p", t: `Subject: Award of supply, ${project} (${code}), ${site}`, b: true },
    { k: "p", t: `Further to your quotation and the evaluation by the purchase committee, the University awards you the supply, installation and commissioning of the items below for a total of PKR ${pk(t)}.` },
    { k: "t", cols: [["#", 22, "l"], ["Item", 293, "l"], ["Qty", 80, "r"], ["Amount (PKR)", 120, "r"]], rows: items.map((it, i) => [String(i + 1), it.description, `${pk(it.qty)} ${it.unit}`, pk(it.total)]), total: ["Total", pk(t)] },
    { k: "p", t: `Delivery to the site is required by ${dmy(by)}. An advance of 30% is paid against a bank guarantee. Please confirm acceptance within seven days. Project manager: ${manager}.` },
    { k: "sign", rows: [["For the University", TEAM.manager_pmo.name, dm(date)], ["Accepted by", vendor, dm("2026-09-14")]] },
  ]] }, reading: { doc_type: "Letter of award", title: `Award to ${vendor}`, summary: `${vendor} is awarded ${items.length} items for PKR ${pk(t)}. Delivery is due by ${dmy(by)}; a 30% advance is paid against a bank guarantee.`,
    facts: [fact("Award value", `PKR ${pk(t)}`), fact("Delivery due", dmy(by)), fact("Advance", "30%"), fact("Reference", ref), fact("Accept within", "seven days")] } };
}
/** A one-page paper: title, reference, date, key facts, text, table, signatures. */
export function paper({ dept = PMO_ORG, org = OFFICE, style = "office", title, sub, kv, body = [], sign = [], reading, page2 }) {
  return { spec: { style, org, dept, title, sub, pages: [[...(kv ? [{ k: "kv", cols: 3, rows: kv }] : []), ...body, ...(sign.length ? [{ k: "sign", rows: sign }] : [])], ...(page2 ? [page2] : [])] }, reading: { ...reading, facts: reading.facts.map((x) => fact(x[0], x[1], x[2] || 1)) } };
}
/** Comparative statement of the vendors for one purchase. */
export function comparative({ no, date, subject, code, project, items, vendors, approved, note }) {
  const best = vendors.find((v) => v.name === approved);
  return { spec: { style: "form", org: OFFICE, dept: "PURCHASE OFFICE", title: "Comparative statement", sub: `${no}  |  ${dmy(date)}`, pages: [[
    { k: "kv", cols: 3, rows: [["Purchase", subject], ["Project", project], ["Project ID", code]] },
    { k: "h", t: "Items at the approved price" }, { k: "t", cols: [["#", 22, "l"], ["Item", 233, "l"], ["Qty", 60, "r"], ["Unit price (PKR)", 100, "r"], ["Amount (PKR)", 100, "r"]], rows: items.map((it, i) => [String(i + 1), it.name, `${pk(it.qty)} ${it.unit}`, pk(it.unit_price), pk(it.amount)]), total: [approved, pk(best.total)] },
    { k: "h", t: "Offers compared" }, { k: "t", cols: [["Vendor", 190, "l"], ["Total (PKR)", 100, "r"], ["Remark", 225, "l"]], rows: vendors.map((v) => [v.name + (v.name === approved ? " (approved)" : ""), pk(v.total), v.note]) },
    { k: "p", t: note }, { k: "sign", rows: [["Prepared by", "Purchase Office", dm(date)], ["Recommended by", TEAM.exec_pmo.name, dm(date)], ["Approved by", TEAM.manager_pmo.name, dm(date)]] },
  ]] } };
}
/** The text of one page, as the checks of gen.mjs see it. */
export const pageText = (spec, n) => { const out = [spec.org, spec.dept, spec.title, spec.sub]; const add = (b) => { for (const v of [b.t, b.no, b.scale, b.width, b.date]) if (v) out.push(String(v)); for (const r of b.rows || []) out.push(r.join(" | ")); for (const r of b.rooms || []) out.push(r.slice(4).join(" | ")); if (b.total) out.push(b.total.join(" | ")); };
  (spec.pages[n - 1] || []).forEach(add); return out.join("\n"); };
export const unitHead = (ccCode) => UNIT_HEAD[ccCode] || ["Jamil Stanhope", "Registrar"];
export const director = (site) => DIRECTOR[site];
