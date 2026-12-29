// The invented world: turns the forms of pdds.mjs into the tables PMO Review reads (proposals, their files, the code checks, the
// AI reading) and into the documents behind every file. The code checks are the portal's own (../review.mjs), run on these rows.
import { ITEMS, FORMS, ORDER } from "./pdds.mjs";
import { charter, deliverables, businessPlan, financials, quotation, boq, layout, monthsDays, total, pk } from "./docs.mjs";
import { TEAM, DESIGNATION } from "./people.mjs";
import { UNIT_HEAD, DIRECTOR } from "./people.mjs";

export const itemsOf = (k) => (ITEMS[k] || []).map(([description, qty, unit, unit_cost, accept]) => ({ description, qty, unit, unit_cost, total: qty * unit_cost, accept }));
const PDF = "application/pdf";
const MODEL = "Claude (a prepared example)";
const safe = (s) => s.replace(/[^A-Za-z0-9.-]+/g, "_").replace(/_?\._?/g, ".").replace(/^_|[_.]+$/g, "");
const addDay = (d, n) => new Date(Date.parse(d.slice(0, 10) + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const work = (d) => { const w = new Date(d + "T00:00:00Z").getUTCDay(); return w === 6 ? addDay(d, 2) : w === 0 ? addDay(d, 1) : d; };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const stamp = (d, h, m) => `${d.slice(8, 10)} ${MON[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)} ${String(((h + 11) % 12) + 1).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;

/* What the assistant says about each form: [reason, passage quoted word for word]. risks may carry a verdict and suggestions,
   specs the lines without a size or model. gen.mjs checks that every passage stands in the form. */
const READ = {
  A6: { problem: ["It says what fails, how often and who is affected", "Drains back up every week"], objectives: ["A number, a scope and a date that can be checked", "Renew all 24 washrooms on three floors by 31 October 2026"], success: ["Each point can be counted at handover", "no drain complaint in the first 60 days"],
    risks: ["They fit a building that stays occupied", "Hidden leaks behind the old tiles add work"], specs: ["Three of four lines are lump sums that the bill of quantities breaks down", []] },
  A7: { problem: ["The loss is given in days and desks", "Carrying them back and forth takes two days before every session"], objectives: ["A quantity tied to the examination date", "240 seats before the mid-term examinations on 19 October 2026"], success: ["Set-up time before and after is stated", "set-up time down from two days to three hours"],
    risks: ["Delivery is the right first risk for furniture with a fixed date", "The supplier delivers the second batch late"], specs: ["Quantities are clear; sizes stand in the quotation only", []] },
  A1: { problem: ["It compares practice hours given and required", "four hours of simulated practice a year where the curriculum asks for twenty"], objectives: ["Opening date and hours per student are both measurable", "give every final-year student 20 practice hours in the 2027 academic year"], success: ["Slots per week are compared with today", "72 practice slots a week instead of 40"],
    risks: ["Imported equipment makes customs the main risk", "Customs clearance of the simulators takes longer than planned"], specs: ["Items are named with quantities; models stand in the quotations", []] },
  A2: { problem: ["Demand and seats are given side by side", "300 readers compete for the 140 seats of the reading hall"], objectives: ["A number of seats and a term to open them for", "Open 68 new seats, 48 of them in pods"], success: ["Occupancy and noise can be measured", "Pods booked at least 60% of the time in the first term"],
    risks: ["All three are typical for works above a reading hall", "Noise from the works disturbs readers below"], specs: ["Pods, screens and kiosks are counted; the works follow the bill of quantities", []] },
  A3: { problem: ["Two outages with their length are named", "the student portal, the Wi-Fi and the phones were down for more than five hours"], objectives: ["Equipment and date are exact", "into service by 30 November 2026"], success: ["Failover time and a period without outages are testable", "Failover in under two seconds"],
    risks: ["The second risk came true: ten more closets were found in September", "More wiring closets need new switches than counted"], specs: ["Port counts of the switches stand in the quotations only", [2]] },
  A4: { problem: ["The accreditation finding gives the reason and the urgency", "cannot send alarms to a central station"], objectives: ["Beds, date and the way of working are given", "Bring all 12 ICU beds under central monitoring by 28 February 2027"], success: ["Alarm time and training are measurable", "Every alarm reaches the central station within three seconds"],
    risks: ["Network integration is the critical step and is named", "Integration with the hospital network needs vendor engineers"], specs: ["Clear quantities; the monitor model stands in the quotation", []] },
  A8: { problem: ["Broken chairs are tied to missed procedures", "90 students miss required procedures and patients are sent home"], objectives: ["Eight chairs, a date and an open clinic", "eight new chairs in use by 15 January 2027"], success: ["Cancelled sessions and waiting time can be counted", "no session cancelled for a technical reason in the first term"],
    risks: ["The change-over with an open clinic is rightly first", "Old chairs must go without stopping clinics"], specs: ["The plant should name its air flow; the quotation does", [2]] },
  A5: { problem: ["The bill is given in rupees and compared with the past", "twice as much as three years ago"], objectives: ["Power, date and savings are all numbers", "cut the electricity bill of the campus by 28%"], success: ["Units and savings of the first year can be read from the meter", "At least 230,000 units produced in the first year"],
    risks: ["The roof load must be settled before mounting", "Roofs may need reinforcement"], specs: ["Panels and inverters are rated; the structure is a lump sum", []] },
  A9: { problem: ["The queue is counted", "700 applicants a day queue at three counters"], objectives: ["Counters, seats and a date", "Open six counters and a waiting area for 40"], success: ["Waiting time in January is the right measure", "Average waiting time below 30 minutes in January 2027"],
    risks: ["Both are manageable with works in two halves", "The office must stay open during the works"], specs: ["The counters are one lump sum; the drawing shows them", [1]] },
  D1: { problem: ["Lost training time is described by season", "two of three teams cannot train after their classes"], objectives: ["Light level and date are given", "Light the pitch and the track to 300 lux by 31 March 2027"], success: ["Light spill at the boundary is included, which answers the neighbours", "light spill below the limit at the boundary"],
    risks: ["Neighbours and foundations are the two real ones", "Neighbours complain about the light"], specs: ["Fixtures are rated and masts counted", []] },
  D4: { problem: ["Unreadable entries and the fire drill make the case", "90 entries could not be read"], objectives: ["Three kiosks and a date", "Replace the paper book with three kiosks by 31 January 2027"], success: ["40 seconds per visitor can be timed", "Every visitor signed in within 40 seconds"],
    risks: ["They are realistic but small", "Network point missing at gate 2", "partly", ["Visitor data must be kept safe and deleted in time"]], specs: ["Kiosks and printers are counted; the software term is stated", []] },
  N8: { problem: ["Age, load and the inspector's warning are named", "the food inspector has given a warning"], objectives: ["A handover date, but nothing about meals or temperature", "Hand over a renewed kitchen before the second half of the spring term"], success: ["Meals and temperature can be checked", "kitchen temperature below 30 degrees"],
    risks: ["The short winter break is the main risk", "Works run longer than the break"], specs: ["The cooking line needs the number of burners and its gas load", [1, 3]] },
  N3: { problem: ["Weight, age and the price of sending linen out are all given", "linen is sent out at PKR 85 a kilo"], objectives: ["Daily capacity and a date", "Wash 2,400 kg a day in house by 30 April 2027"], success: ["Thirty days without a shortage is a clear test", "No ward without linen for 30 days in a row"],
    risks: ["Steam supply is the right first risk; the boiler test on 26 October will answer it", "Steam supply may not support the new machines"], specs: ["Capacity of the washers and dryers and the width of the ironer are stated", []] },
  N1: { problem: ["The damage is counted and the locked room explained", "dust and light have already spoiled eleven of them"], objectives: ["Specimens, date and opening days are measurable", "Show all 180 specimens in sealed cases by 28 February 2027"], success: ["The survey score gives a second, independent measure", "a student rating of at least 4 out of 5"],
    risks: ["Moving old specimens is the main risk and is named", "Specimens may be damaged while being moved"], specs: ["Two lines give no size: cabinets and wall cases can be 1 m or 3 m wide", [1, 2]] },
  S2: { problem: ["Patients, waiting days and the effect on teaching are all given", "Forty patients a week are sent to a clinic in the city, wait nine days for an image"], objectives: ["The first image and the weekly number are both dated", "serve 40 patients a week from the first month"], success: ["Same-day images and trained students can be counted", "90 students trained and signed off by June 2027"],
    risks: ["The approval of the shielding decides the start", "The shielding approval takes longer than planned"], specs: ["Sensor sizes and the shielding are stated", []] },
};
const OF = { problem: "problem", objectives: "objectives", success: "success", risks: null };
const LABEL = { problem: ["ai_problem", "Problem is clear", "clear"], objectives: ["ai_objectives", "Objectives are measurable", "measurable"], success: ["ai_success_criteria", "Success criteria are measurable", "measurable"], risks: ["ai_risks", "Risks are realistic", "realistic"] };

/** The passages the reading quotes, for the check in gen.mjs: [proposal, passage, text it must stand in]. */
export const quotedPassages = () => ORDER.flatMap((k) => Object.keys(OF).map((q) => [FORMS[k].no, READ[k][q][1], q === "risks" ? FORMS[k].risks.map((r) => r[0]).join("\n") : FORMS[k][q]]));

function aiChecks(k, f, items, quotes, grand) {
  const R = READ[k], out = [], money = (n) => `PKR ${pk(n)}`;
  for (const q of Object.keys(OF)) { const [reason, passage, verdict, more] = R[q], [id, label, good] = LABEL[q], v = verdict || good, note = v !== good;
    out.push({ id, group: "AI reading", label, status: note ? "info" : "pass", verdict: v, detail: `${reason}: "${passage}".`, ...(more ? { items: more.map((s) => `Possible risk: ${s}`) } : {}) }); }
  const [why, lines] = R.specs, warn = lines.length > 1;
  out.push({ id: "ai_specs", group: "AI reading", label: "Items are specified", status: !lines.length ? "pass" : warn ? "warn" : "info", verdict: lines.length ? "partly" : "specified", detail: `${why}.`,
    ...(lines.length ? { items: lines.map((n) => `Line ${n}: ${items[n - 1].description}`) } : {}), ...(warn ? { comment: `Specifications: Please give the size, model or key features of ${lines.map((n) => items[n - 1].description.split(",")[0].toLowerCase()).join(" and ")}.` } : {}) });
  const said = quotes.map((q) => `${q.vendor}: ${money(q.total)}`), sumQ = quotes.reduce((s, q) => s + q.total, 0), label = "Quotations match the cost table";
  const whole = quotes.find((q) => q.total === grand), best = [...quotes].sort((a, b) => a.total - b.total)[0];
  if (!quotes.length) out.push({ id: "ai_quotes", group: "AI reading", label, status: "warn", detail: "No vendor quotation with a total was found in the attached files.", comment: "Quotations: Please attach readable vendor quotations that show the quoted total." });
  else if (whole) out.push({ id: "ai_quotes", group: "AI reading", label, status: "pass", detail: `${whole.vendor}: ${money(whole.total)} matches the grand total.${quotes.length > 1 ? ` It is the lowest of ${quotes.length} offers.` : ""}`, ...(quotes.length > 1 ? { items: said } : {}) });
  else { const used = quotes.filter((q) => q.factor === 1), backed = used.reduce((s, q) => s + q.total, 0), open = grand - backed;
    out.push({ id: "ai_quotes", group: "AI reading", label, status: open ? "info" : "pass", items: said, detail: open ? `The offers of ${used.map((q) => q.vendor).join(" and ")} cover ${money(backed)} of ${money(grand)}. The remaining ${money(open)} (${items.filter((it, i) => !used.some((q) => (q.lines || []).includes(i + 1))).map((it) => it.description.split(",")[0].toLowerCase()).join(", ")}) has no quotation.`
      : `The offers of ${used.map((q) => q.vendor).join(" and ")} add up to the grand total, ${money(grand)}.${quotes.length > used.length ? " The other offers are higher." : ""}` }); }
  void sumQ; void best;
  return out;
}

const DECISION = (role, name, status, when, extra = {}) => ({ kind: "decision", role, name, status, when, reason: null, recommendation_cost: null, update_reason: null, updated_by: null, ...extra });
function timeline(k, f, head, dir, officer, grand) {
  const d0 = (f.first || f.received).slice(0, 10), h = Number((f.first || f.received).slice(11, 13)) + 5, t = [];
  if (head[0] !== dir[0]) t.push(DECISION(head[1], head[0], "Recommended", stamp(d0, Math.min(16, h + 2), 20)));
  t.push(DECISION(dir[1], dir[0], "Recommended", stamp(work(addDay(d0, 1)), 11, 35)));
  if (f.queue === "manage" && !f.again) return t;
  const dec = f.decided, back = (n) => { let d = dec; for (let i = 0; i < n; i++) { d = addDay(d, -1); while ([0, 6].includes(new Date(d + "T00:00:00Z").getUTCDay())) d = addDay(d, -1); } return d; };
  if (f.reason) { t.push(DECISION(officer.title, officer.name, "Reviewed", stamp(back(1), 15, 10))); t.push(DECISION(TEAM.manager_pmo.title, TEAM.manager_pmo.name, "Rejected", stamp(dec, 16, 20), { reason: f.reason })); }
  else { const all = f.status === "All Approved";
    t.push(DECISION(officer.title, officer.name, "Recommended", stamp(back(all ? 3 : 2), 14, 5), { recommendation_cost: grand }));
    t.push(DECISION(TEAM.manager_pmo.title, TEAM.manager_pmo.name, "Recommended", stamp(back(all ? 2 : 1), 10, 40), { recommendation_cost: grand }));
    t.push(DECISION(TEAM.head_pmo.title, TEAM.head_pmo.name, "Approved", stamp(back(all ? 2 : 0), all ? 16 : 11, 30), { recommendation_cost: grand }));
    if (all) { t.push(DECISION("Finance Director", "Rabia Thornton", "Approved", stamp(back(1), 12, 15), { recommendation_cost: grand })); t.push(DECISION("Executive Director", "Kamran Ellery", "Approved", stamp(dec, 11, 5), { recommendation_cost: grand })); } }
  if (f.again) { t.push({ kind: "update", role: null, name: null, status: null, when: stamp(f.again.slice(0, 10), 13, 45), reason: null, recommendation_cost: null, update_reason: "Two quotations attached. The boiler test is booked for 26 October; the business plan says what happens if the steam is not enough.", updated_by: "Hira Brookes" });
    t.push(DECISION(dir[1], dir[0], "Recommended", stamp(f.again.slice(0, 10), 15, 30))); }
  return t;
}

/** Everything PMO Review reads, plus the documents behind it. */
export function buildProposals({ uid, NOW, byKey, P, cc, PMO, PM, SIZES, reviewPdd, plan }) {
  const rows = [], files = [], reviews = [], readings = [], docs = {}, assets = [], charters = {}, quotesOf = {};
  let fid = 900, rid = 0;
  for (const k of ORDER) {
    const f = FORMS[k], pr = byKey(k), ccode = P.find((x) => x.key === k).ccode, C = cc(ccode), items = itemsOf(k), typed = f.typed || {};
    const shown = items.map(({ accept, ...it }, i) => ({ ...it, total: typed[i + 1] ?? it.total })), grand = total(items);
    const pm = PM[pr._pm], head = UNIT_HEAD[ccode], dir = DIRECTOR[pr.campus], officer = ["Northbridge", "Lakeside", "Hostels", "Hillview"].includes(pr.campus) ? TEAM.po1 : TEAM.po2;
    const p = { name: pr.name, code: pr.code, pm: pm?.full_name, cc: C.name, start: pr.start_date, end: pr.end_date, head };
    const steps = timeline(k, f, head, dir, officer, grand), slots = [], quotes = [];
    const file = (category, group, title, name, made) => { const id = ++fid, path = `${f.id}/${category}/${name}`;
      docs[path] = made.spec; assets.push({ file_path: path, file_name: name, kind: "proposal", mime_type: PDF, uploaded_at: f.again || f.received, type: "doc", doc: path, bucket: "epdd-files", key: k });
      files.push({ id, pdd_id: f.id, category, title, file_name: name, storage_path: path, size_bytes: SIZES[path] ?? 2600, mime: PDF, status: "stored", error: null, sha256: `demo-${id}`, first_seen_at: f.again || f.received, fetched_at: f.again || f.received });
      if (category !== "charter") slots.push({ group, category, title, file: name });
      const rd = made.reading;
      if (category !== "charter") readings.push({ id: uid("ef1e0001"), epdd_file_id: id, pdd_id: f.id, file_name: name, category, doc_type: rd.doc_type, title: rd.title, summary: rd.summary, facts: rd.facts, pages: made.spec.pages.length, status: "read", error: null, model: "claude-opus-5-6", confirmed: false, created_at: new Date(Date.parse(f.again || f.received) + (11 + (id % 8)) * 6e4).toISOString().slice(0, 19) + "Z" });
      return made; };
    file("general", "General", "Deliverables (Annexure A)", "Deliverables_Annexure_A.pdf", deliverables(f, p, items));
    file("general", "General", "Business Plan (Annexure B)", "Business_Plan_Annexure_B.pdf", businessPlan(f, p, items));
    if (f.fin) file("general", "General", "Financial Metrics (Annexure C)", "Financial_Metrics_Annexure_C.pdf", financials(f, p, items));
    const buys = f.types.includes("Simple Procurement");
    (f.noquote ? [] : f.q || []).forEach(([vendor, no, date, lines, factor, note], i) => {
      const picked = items.map((it, n) => ({ ...it, n: n + 1 })).filter((it) => !lines || lines.includes(it.n));
      const made = file(buys ? "simpleprocurement" : "renovation", buys ? "Simple Procurement" : "Renovation / Maintenance", (f.q || []).length > 1 ? `Quotation ${i + 1}` : "Quotation", `Quotation_${safe(vendor)}.pdf`, quotation({ vendor, no, date, lines: picked, factor, note, project: pr.name, site: pr.campus }));
      quotes.push({ vendor, total: made.total, lines, factor, no }); });
    if (f.types.includes("Renovation/Maintenance") && !f.nodrawing) { file("renovation", "Renovation / Maintenance", "Layout / Drawings", `Layout_${safe(pr.name)}.pdf`, layout(k, f, p)); file("renovation", "Renovation / Maintenance", "BOQ", `BOQ_${safe(pr.name)}.pdf`, boq(k, f, p)); }
    const ch = charter(f, p, shown, { grand, steps: steps.filter((s) => s.kind === "decision") });
    charters[k] = ch; quotesOf[k] = quotes;
    file("charter", "Proposal", "PDD (PDF)", `${f.no}_${safe(pr.name)}.pdf`, ch);
    const manage = f.queue === "manage";
    const row = { id: f.id, pdd_number: f.no, project_name: pr.name, campus: f.campus, initiated_by: pm?.full_name || "Campus office", initiated_by_designation: pm ? DESIGNATION[pm.username] : "Campus office", initiated_by_email: pm?.email || null,
      su_head: `${head[0]}, ${head[1]}`, project_type: f.type || "Budgeted", cost_center: C.name, grand_total: grand, estimated_total: grand, currency: "PKR", start_date: pr.start_date, finish_date: pr.end_date, submitted_on: (f.first || f.received).slice(0, 10), received_at: f.received,
      epdd_status: f.status, epdd_status_code: null, queue: f.queue || "status", epdd_url: null, source_created_at: f.first || f.received, source_updated_at: f.received, content_hash: `demo-${f.id}`, raw: {}, is_history: !manage, detail_needed: false, detail_synced_at: f.received,
      linked_project_id: null, link_source: null, first_seen_at: f.first || f.received, last_synced_at: NOW, changed_at: f.again || null, seen_at: manage ? f.seen : f.received, seen_by: manage && !f.seen ? null : PMO.id, approvals: steps,
      pdd: { project_name: pr.name, campus: f.campus, project_type: f.type || "Budgeted", cost_center: C.name, currency: "PKR", date: (f.first || f.received).slice(0, 10), start_date: pr.start_date, finish_date: pr.end_date, estimated_duration: monthsDays(pr.start_date, pr.end_date),
        problem: f.problem, opportunity: f.opportunity, proposed_solution: f.solution, objectives: f.objectives, success_criteria: f.success, stakeholders: f.stake, related_target: f.target, description: f.description,
        risks: f.risks.map(([risk, impact]) => ({ risk, impact })), experts: f.experts.map(([name, email, contact]) => ({ name, email, contact: contact || null })), strategic_priorities: [f.prio], strategic_themes: f.themes, items: shown, grand_total: grand, estimated_total: grand, doc_types: f.types, file_slots: slots } };
    const mine = files.filter((x) => x.pdd_id === f.id && x.category !== "charter"), rv = reviewPdd({ ...row, ...(f.type === "Non-Budgeted" && !manage ? { linked_project_id: pr.id, link_source: "pmo" } : {}) }, mine, plan);
    row.linked_project_id = rv.linked?.id ?? null; row.link_source = rv.linkSource;
    const at = f.again || f.received, t = (min) => new Date(Date.parse(at) + min * 6e4).toISOString().slice(0, 19) + "Z";
    reviews.push({ id: ++rid, pdd_id: f.id, content_hash: row.content_hash, status: "done", verdict: rv.verdict, summary: rv.summary, checks: rv.checks, model: "rules-3", created_at: t(4), finished_at: t(4) });
    const ai = aiChecks(k, f, shown, quotes, grand), n = ai.filter((c) => c.status === "warn").length;
    reviews.push({ id: ++rid, pdd_id: f.id, content_hash: row.content_hash, status: "done", verdict: null, summary: n ? `${n} point${n === 1 ? "" : "s"} to look at.` : "Nothing further to look at.", checks: ai, model: `ai-4:${MODEL}`, created_at: t(9), finished_at: t(9) });
    rows.push(row);
  }
  return { epdd_pdds: rows, epdd_files: files, epdd_reviews: reviews, epdd_file_readings: readings, docs, assets, charters, quotesOf };
}
