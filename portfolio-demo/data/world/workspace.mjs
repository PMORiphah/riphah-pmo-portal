// The invented world: the PMO Workspace. Tasks of the team (open and finished), purchase requests that wait and that were made,
// four comparative statements and the e-mails that released them.
import { TEAM } from "./people.mjs";
import { comparative, dm, pk } from "./docs.mjs";
import { ITEMS } from "./pdds.mjs";

// person → open: [title, due, priority, note, added on]
const OPEN = {
  pmo_todo: [
    ["Send the October board report for review", "2026-10-20", "high", "Draft is ready. Two sentences on the network project are missing.", "2026-10-15"],
    ["Decide on the six differences with SAP", "2026-10-16", "high", "Five came with the readings of 14 and 15 October. Start with the two new releases.", "2026-10-15"],
    ["Book the board room for the November review", "2026-10-22", "normal", null, "2026-10-12"],
    ["Collect the completion documents of three closed projects", "2026-10-13", "normal", "Shelving, sterilisation room and sports hall are here; the firewall is still open.", "2026-10-01"],
    ["Name a project manager for the Lakeside fire alarm", "2026-10-30", "normal", "Two interviews held on 7 October.", "2026-09-28"],
    ["Print new site signs for the visits", null, "low", null, "2026-10-08"],
  ],
  head_pmo: [
    ["Decide on the change request for ten wiring closets", "2026-10-16", "high", "PKR 1,150,000. Procurement holds the price until 20 October.", "2026-10-13"],
    ["Ask the Finance Director for the second release of the skills lab", "2026-10-19", "high", "99% of the first release is spent or ordered.", "2026-10-14"],
    ["Present the half-year outlook to the board", "2026-10-27", "normal", "Three pages, no tables.", "2026-10-09"],
    ["Sign the completion letter for the faculty lounge", "2026-10-13", "normal", null, "2026-10-06"],
  ],
  manager_pmo: [
    ["Follow up on the two past projects without progress", "2026-10-14", "high", "OPD waiting area: new tender on the 20th. Nurse call: waits for the second release.", "2026-10-07"],
    ["Compare the October cash flow with the plan", "2026-10-20", "normal", null, "2026-10-12"],
    ["Agree the vendor list for 2027 with Purchasing", "2026-10-23", "normal", "Twelve vendors. Two of them had late deliveries this summer.", "2026-10-05"],
    ["Close the last audit points of the past projects", "2026-10-30", "normal", "Four of eleven are open.", "2026-09-22"],
    ["Write the leave plan for December", null, "low", null, "2026-10-12"],
  ],
  exec_pmo: [
    ["Ask the customs agent for the new date of the simulators", "2026-10-15", "high", "Last word: 30 November. The shipping papers should be in by today.", "2026-10-12"],
    ["Compare three offers for the pharmacy's power line", "2026-10-21", "normal", null, "2026-10-13"],
    ["Prepare the contract for the science block roof", "2026-10-28", "normal", "Work starts on 16 November, after the wet weeks.", "2026-10-05"],
    ["Update the purchasing calendar", "2026-10-12", "low", "The furniture for Eastgate moved by eleven days.", "2026-10-02"],
  ],
  po1: [
    ["Walk through Block C with the warden", "2026-10-17", "high", "Nine points on the snag list, four still open. Bring the list of 12 October.", "2026-10-13"],
    ["Ask for fabric samples before the library committee meets", "2026-10-19", "normal", "The committee meets on 21 October.", "2026-10-07"],
    ["Check the drawing for the two steel beams", "2026-10-20", "normal", null, "2026-10-12"],
    ["Photograph the solar roof after the next delivery", "2026-10-23", "low", null, "2026-10-08"],
  ],
  po2: [
    ["Be on site for the monitor test in the ICU", "2026-10-21", "high", "The vendor's two engineers arrive at eight.", "2026-10-08"],
    ["Plan the night work for theatre 5", "2026-10-16", "high", "Booked for 18 October, eight in the evening to five.", "2026-10-10"],
    ["Survey the ceiling of the lecture theatre", "2026-10-20", "normal", null, "2026-10-09"],
    ["Get the warranty papers for the lounge furniture", "2026-10-09", "normal", "Finance has the bill; the five-year guarantee on the sofas is still missing.", "2026-09-24"],
  ],
  mto1: [
    ["Bring the folders of six projects up to date", "2026-10-22", "normal", "Award letters and delivery notes. Three of six are done.", "2026-10-05"],
    ["Send the weekly status round", "2026-10-16", "normal", "Every Friday by noon.", "2026-10-12"],
    ["Label the site photographs of September", "2026-10-19", "low", null, "2026-10-07"],
  ],
};
// person → finished: [title, added on, finished on, note]
const DONE = {
  pmo_todo: [["Publish the September board report", "2026-10-01", "2026-10-02"], ["Enter the approvals of the 8 October meeting", "2026-10-08", "2026-10-08"], ["Write to the four units without a proposal", "2026-09-14", "2026-09-18"], ["Check the budget figures of all sites", "2026-09-07", "2026-09-10"], ["File the signed proposals", "2026-08-24", "2026-08-27"], ["Invite the new users", "2026-08-17", "2026-08-19"], ["Send the statement of carried-forward projects to Finance", "2026-09-22", "2026-09-29"], ["Read the first SAP report", "2026-10-06", "2026-10-08"], ["Order visitor helmets", "2026-10-05", "2026-10-13"]],
  head_pmo: [["Review the risk register with all managers", "2026-09-15", "2026-09-29"], ["Answer the board's question on solar savings", "2026-09-28", "2026-10-01"], ["Interview two candidates for Lakeside", "2026-09-30", "2026-10-07"], ["Approve the quiet booths for the library", "2026-09-04", "2026-09-09"], ["Meet the Dean about the skills lab opening", "2026-08-20", "2026-08-26"], ["Agree the review dates until June", "2026-08-31", "2026-09-04"], ["Thank the accreditation visitors", "2026-10-09", "2026-10-12"]],
  manager_pmo: [["Check the bills of quantities of three projects", "2026-08-19", "2026-08-25"], ["Send back the cafeteria proposal with a clear list", "2026-09-15", "2026-09-17"], ["Meet Finance about the first release of the fume hoods", "2026-10-01", "2026-10-08"], ["Prepare the September figures", "2026-09-28", "2026-10-01"], ["Close seven audit points", "2026-09-01", "2026-09-22"], ["Agree the format of the monthly report", "2026-08-10", "2026-08-20"], ["Visit the Westfield sites", "2026-10-06", "2026-10-13"]],
  exec_pmo: [["Prepare the contract for the solar roof", "2026-08-12", "2026-08-31"], ["Negotiate the price of the study pods", "2026-08-10", "2026-08-19"], ["Get the late-delivery clause into the desk order", "2026-08-24", "2026-08-28"], ["Compare the offers for the dental chairs", "2026-08-21", "2026-08-27"], ["Ask three vendors for camera prices", "2026-08-17", "2026-08-24"], ["Settle the scratched chairs with the supplier", "2026-09-26", "2026-10-06"], ["Check the bank guarantee of the simulator vendor", "2026-09-10", "2026-09-14"], ["Collect the insurance papers for the roof work", "2026-10-07", "2026-10-13"], ["Agree a second test date with the monitor vendor", "2026-10-09", "2026-10-14"]],
  po1: [["Hand over the pods with the library", "2026-09-10", "2026-09-16"], ["Measure the roof of block 4 again", "2026-09-28", "2026-10-08"], ["Agree weekend shifts with the warden", "2026-08-10", "2026-08-14"], ["Count the wiring closets in all blocks", "2026-09-02", "2026-09-15"], ["Collect the test report of the new core switches", "2026-09-14", "2026-09-21"], ["Walk through the gas works with the contractor", "2026-10-01", "2026-10-09"], ["Write the minutes of the 8 October meeting", "2026-10-08", "2026-10-09"], ["Check the delivery of the ward beds", "2026-09-25", "2026-09-28"], ["Send the camera plan to Student Affairs", "2026-10-09", "2026-10-14"]],
  po2: [["Hand over the reception kiosks", "2026-08-17", "2026-08-24"], ["Check the lights in theatres 1 and 2", "2026-08-24", "2026-08-31"], ["Inspect theatres 3 and 4 with the theatre manager", "2026-09-21", "2026-10-03"], ["Count the desks and chairs at Eastgate", "2026-09-25", "2026-10-01"], ["Agree the counter layout with Admissions", "2026-09-08", "2026-09-15"], ["Close the snag list of the faculty lounge", "2026-09-07", "2026-09-18"], ["Book the boiler test for the laundry", "2026-10-07", "2026-10-12"], ["Plan three open counters during admissions week", "2026-10-01", "2026-10-07"]],
  mto1: [["Scan the July award letters", "2026-08-17", "2026-08-21"], ["Send the weekly status round (18 Sep)", "2026-09-14", "2026-09-18"], ["Send the weekly status round (25 Sep)", "2026-09-21", "2026-09-25"], ["Send the weekly status round (2 Oct)", "2026-09-28", "2026-10-02"], ["Send the weekly status round (9 Oct)", "2026-10-05", "2026-10-09"], ["Sort 140 site photographs by project", "2026-08-24", "2026-09-03"], ["List the missing completion documents", "2026-09-28", "2026-10-06"], ["Set up the folders of the new projects", "2026-08-10", "2026-08-13"], ["Collect the signatures on two change requests", "2026-09-07", "2026-09-10"]],
};
const PRIO = { "Publish the September board report": "high", "Review the risk register with all managers": "high", "Get the late-delivery clause into the desk order": "high", "Measure the roof of block 4 again": "high", "Hand over the reception kiosks": "high" };

// waiting: [title, added on, priority, project key or past ID or null, note]
const WAITING = [
  ["Medical gas works, second bill", "2026-10-14", "normal", "A1", "Contractor asks for the second 30% once the first floor ring is tested."],
  ["Two inverters, 50 kW each", "2026-10-13", "high", "A5", "Price is valid until 31 October."],
  ["Number plates for the last 60 desks", "2026-10-09", "normal", "A7", "Small order; the desks themselves are on their way."],
  ["PMO's scanner and shelves", "2026-10-08", "low", null, "Small order for our own office. No project."],
  ["Camera brackets on the hostel side", "2026-10-05", "normal", "A11", "Waits for the letter of Student Affairs."],
  ["Second lift cabin", "2026-10-02", "normal", "ET.250010-02", "The remaining PKR 1,300,000 must be released first."],
  ["Seven dental chair units, main order", "2026-09-29", "high", "A8", "20% is paid. Finance asks for the release plan until January."],
  ["Two more gate readers", "2026-09-22", "normal", "EU.261050-05", "Vendor changed the model; a new quotation has been asked for."],
];
// made: [title, added on, made on, by, project key or past ID, documents]
const MADE = [
  ["Two reception kiosks", "2026-07-06", "2026-07-08", "po2", "C2"],
  ["Two core switches", "2026-07-29", "2026-08-03", "exec_pmo", "A3"],
  ["Surgical lights, theatres 1 to 4", "2026-07-30", "2026-08-06", "exec_pmo", "A13"],
  ["Sanitary fittings, Block C", "2026-08-10", "2026-08-13", "po1", "A6", "fittings"],
  ["Lounge furniture", "2026-08-05", "2026-08-10", "po2", "C1"],
  ["12 study pods", "2026-08-11", "2026-08-20", "exec_pmo", "A2", "pods"],
  ["Cameras and recorder", "2026-08-18", "2026-08-27", "exec_pmo", "A11"],
  ["240 desks, chairs and podiums", "2026-08-24", "2026-08-31", "po2", "A7"],
  ["Ward beds and lab furniture", "2026-09-01", "2026-09-09", "po1", "A1", "beds"],
  ["Patient simulators and trainers", "2026-09-02", "2026-09-11", "exec_pmo", "A1", "simulators"],
  ["Ten distribution switches", "2026-09-07", "2026-09-10", "po1", "A3"],
  ["Sliding gate for the playground", "2026-09-24", "2026-10-07", "po1", "EU.261040-01"],
];
// Comparative statements and the e-mails that released the request. Prices of the chosen offer = the lines of the proposal.
const SIMULATORS = ITEMS.A1.slice(0, 4).map(([name, qty, unit, price]) => [name, qty, unit, price]);
const PAPERS = {
  fittings: { no: "CS-2026-118", date: "2026-08-12", subject: "Sanitary fittings, 24 washrooms", items: [["WC with cistern, complete", 48, "Set", 28500], ["Wash basin with mixer", 36, "Set", 21500], ["Shower set with thermostat", 24, "Set", 24000], ["Mirrors, holders and hooks, per room", 24, "Set", 13000], ["Accessible washroom set", 2, "Set", 70000]], total: 3170000,
    others: [["Northwind Builders", 3395000, "Same make, delivery in five weeks"], ["Bluegate Technologies", 3520000, "Other make, two-year guarantee"]], best: ["Oakridge Interiors", "Lowest price, five-year guarantee, in stock"], note: "All three offers name the same quality. The lowest one also delivers first, in four weeks.",
    pr: "1300004186", released: ["2026-08-13", "15:42"] },
  pods: { no: "CS-2026-124", date: "2026-08-18", subject: "12 study pods for the main library", items: [["Study pod, 4 seats, with table and screen arm", 12, "No", 1150000]], total: 13800000,
    others: [["Harbour Furniture Co.", 14640000, "Fabric in two colours only"], ["Northwind Builders", 15120000, "Delivery after the start of the term"]], best: ["Oakridge Interiors", "Lowest price, meets the noise test (35 dB)"], note: "The three pods were tried by students in July. The chosen one was also the quietest.", sends: "The order for the first six pods goes to Oakridge Interiors today; the other six follow with the next release.",
    pr: "1300004209", released: ["2026-08-21", "11:08"] },
  beds: { no: "CS-2026-131", date: "2026-09-07", subject: "Ward beds and skills lab furniture", items: [["Hospital bed with mattress", 10, "No", 420000], ["Skills lab furniture and storage, complete", 1, "Lot", 4470000]], total: 8670000,
    others: [["Crescent Medical Supplies", 9240000, "Beds only from abroad, ten weeks"], ["Oakridge Interiors", 9050000, "Furniture fits, beds without brakes on all wheels"]], best: ["Harbour Furniture Co.", "Lowest price, beds in stock, four weeks for the furniture"], note: "The department checked a bed of each vendor on 3 September and signed for the chosen one.",
    pr: "1300004262", released: ["2026-09-10", "10:26"] },
  simulators: { no: "CS-2026-133", date: "2026-09-09", subject: "Patient simulators and task trainers", items: SIMULATORS, total: 31180000,
    others: [["Crescent Medical Supplies", 33650000, "Same class of simulator, 20 weeks to deliver"], ["Meridian Lab Equipment", 32400000, "No paediatric simulator of its own, service from abroad"]], best: ["MedSim Partners", "Lowest price, three-year warranty, staff training included"], note: "The clinical tutors tried the simulators of all three vendors on 1 and 2 September. Two of the three met every point of the specification; MedSim is the cheaper of the two.",
    sends: "The order goes to MedSim Partners in two parts: the trainers and a 5% advance on the simulators today, the simulators with the second release.",
    pr: "1300004275", released: ["2026-09-14", "11:35"] },
};

export function buildWorkspace({ uid, PMO, byKey, pastBy, SIZES = {} }) {
  const tasks = [], docs = [], specs = {}, assets = [], PDF = "application/pdf", PNG = "image/png";
  const row = (list, title, at, o = {}) => { const r = { id: uid("7a5b0001"), list, title, note: null, priority: "normal", due_date: null, project_id: null, past_project_id: null, done: false, done_at: null, done_by: null, pr_made_by: null, removed: false, created_by: PMO.id, created_at: at, updated_at: at, ...o }; tasks.push(r); return r; };
  const on = (d, h, i) => `${d}T${String(h).padStart(2, "0")}:${String((i * 13 + 7) % 60).padStart(2, "0")}:00Z`, add = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  for (const [list, L] of Object.entries(DONE)) L.forEach(([title, added, done, note], i) => { const at = on(done, 6 + (i % 5), i); row(list, title, on(added, 5, i), { note: note || null, priority: PRIO[title] || (i % 4 === 3 ? "low" : "normal"), due_date: add(done, [0, 2, -1, 1, 3][i % 5]), done: true, done_at: at < "2026-10-15T05:30:00Z" ? at : "2026-10-15T04:50:00Z", done_by: PMO.id, updated_at: at }); });
  for (const [list, L] of Object.entries(OPEN)) L.forEach(([title, due_date, priority, note, added], i) => row(list, title, added === "2026-10-15" ? `2026-10-15T04:${20 + i * 6}:00Z` : on(added, 6, i), { note, priority, due_date }));
  const place = (k) => (!k ? {} : /^E[UT]\./.test(k) ? { past_project_id: pastBy(k).id } : { project_id: byKey(k).id });
  for (const [title, added, made, by, k, paper] of MADE) {
    const at = on(made, 9, made.charCodeAt(9)), t = row("pending_pr", title, on(added, 6, added.charCodeAt(9)), { ...place(k), done: true, done_at: at, done_by: PMO.id, pr_made_by: by, updated_at: at });
    if (!paper) continue;
    const c = PAPERS[paper], p = byKey(k), items = c.items.map(([name, qty, unit, unit_price]) => ({ name, qty, unit, unit_price, amount: qty * unit_price })), sum = items.reduce((s, x) => s + x.amount, 0);
    if (sum !== c.total) throw new Error(`comparative statement ${paper}: ${sum} is not ${c.total}`);
    const vendors = [{ name: c.best[0], total: c.total, approved: true, note: c.best[1] }, ...c.others.map(([name, total, note]) => ({ name, total, approved: false, note }))];
    const csName = `Comparative Statement ${c.no}.pdf`, csId = uid("9d0c0001"), csPath = `${p.id}/${csId}-Comparative_Statement_${c.no}.pdf`;
    specs[csPath] = comparative({ no: c.no, date: c.date, subject: c.subject, code: p.code, project: p.name, items, vendors, approved: c.best[0], note: c.note }).spec;
    assets.push({ file_path: csPath, file_name: csName, kind: "document", mime_type: PDF, uploaded_at: at, type: "doc", doc: csPath });
    const later = (n) => new Date(Date.parse(at) + n * 6e4).toISOString().slice(0, 19) + "Z", base = { task_id: t.id, model: "claude-opus-5-6", read_error: null, currency: "PKR", confirmed: true, confirmed_by: PMO.id, removed: false, created_by: PMO.id };
    docs.push({ id: csId, kind: "cs", file_name: csName, file_path: csPath, mime_type: PDF, size_bytes: SIZES[csPath] ?? 2600, read_at: later(4), item_count: items.length, approved_vendor: c.best[0], total_amount: c.total, released_on: null, email_subject: null, confirmed_at: later(9), created_at: later(3), updated_at: later(9), ...base,
      reading: { cs_date: c.date, cs_number: c.no, subject: c.subject, items: items.map((x) => ({ ...x, vendor: c.best[0] })), vendors, approved_vendor: c.best[0], currency: "PKR", total_amount: c.total, checks: [] } });
    const [rd, rt] = c.released, relId = uid("9d0c0001"), relName = `PR ${c.pr} released.png`, relPath = `${p.id}/${relId}-PR_${c.pr}_released.png`, subject = `Purchase request ${c.pr} released`, relAt = `${rd}T${String(Number(rt.slice(0, 2)) - 4).padStart(2, "0")}:15:00Z`;
    assets.push({ file_path: relPath, file_name: relName, kind: "document", mime_type: PNG, uploaded_at: relAt, type: "mail", mail: { subject, position: "1 of 214", initials: "PO", from: "Purchase Office", fromMail: "purchasing@university.example", to: `Project Management Office, ${TEAM[by].name}`, when: `${dm(rd)}, ${rt}`,
      lines: ["Dear colleagues,", "", `the purchase request for <b>${c.subject.charAt(0).toLowerCase() + c.subject.slice(1)}</b> has been released. ${c.sends || `The order goes to ${c.best[0]} today.`}`], table: [["PR number", "Project ID", "Vendor", "Amount (PKR)", "Statement"], [c.pr, p.code, c.best[0], pk(c.total), c.no]] } });
    docs.push({ id: relId, kind: "release_email", file_name: relName, file_path: relPath, mime_type: PNG, size_bytes: SIZES[relPath] ?? 60000, read_at: relAt, item_count: null, approved_vendor: null, total_amount: null, released_on: rd, email_subject: subject, confirmed_at: relAt, created_at: relAt, updated_at: relAt, ...base,
      reading: { sent_date: rd, sent_time: rt, from: "Purchase Office", to: "Project Management Office", subject, pr_number: c.pr, summary: `The purchase request for ${c.subject.charAt(0).toLowerCase() + c.subject.slice(1)} was released; the order goes to ${c.best[0]}.`, amount: c.total, checks: [] } });
  }
  for (const [title, added, priority, k, note] of [...WAITING].reverse()) row("pending_pr", title, on(added, 7, added.charCodeAt(9)), { ...place(k), note, priority });
  return { pmo_tasks: tasks, pmo_pr_documents: docs, docs: specs, assets };
}
