// The invented world: projects of earlier fiscal years that are still open (and three that were closed this summer), the
// conversations about them, the statuses the PMO asked for, and one work plan. Two digits after the dot = the year a fiscal
// year ends: 25 = FY 2024-25.
// code, name, campus, fiscal year, approved, released, manager, status, why still open, budget release, start, last chased before the threads, notes
export const PAST = [
  ["EU.241010-02", "Northbridge Library Shelving", "Northbridge", "FY 23-24", 2400000, 2400000, "omar", "closed", "Closed/PCD Received", "2023-11-20", "2023-12-01", "2026-08-30", "Completion document received on 28 August."],
  ["ET.243010-05", "Riverside OPD Waiting Area", "Riverside Hospital", "FY 23-24", 14500000, 14500000, "hira", "open", "No progress", "2024-03-18", "2024-04-01", "2026-09-10", "The seating vendor closed down in March; a new tender is needed for 180 seats."],
  ["EU.241040-03", "Lakeside Hostel Water Tanks", "Lakeside", "FY 23-24", 3850000, 3850000, "faisal", "open", "Snag list with the contractor", "2024-05-06", "2024-05-20", "2026-08-21", null],
  ["EU.251010-03", "Northbridge Seminar Hall Acoustics", "Northbridge", "FY 24-25", 6850000, 6850000, "omar", "open", "In Progress", "2024-11-12", "2024-12-01", "2026-09-30", null],
  ["ET.252010-02", "Hillview Histology Microscopes", "Hillview", "FY 24-25", 9200000, 8740000, "nadia", "open", "In Progress", "2025-01-20", "2025-02-05", "2026-09-01", null],
  ["EU.251020-04", "Campus Firewall Licences", "Northbridge", "FY 24-25", 5250000, 5250000, "imran", "open", "Completion document missing", "2025-03-03", "2025-03-10", "2026-10-06", null],
  ["ET.252020-01", "Dental Sterilisation Room", "Hillview", "FY 24-25", 5100000, 5100000, "nadia", "closed", "Closed/PCD Received", "2024-10-07", "2024-10-20", "2026-08-15", "In daily use since June; completion document received on 12 August."],
  ["ET.250010-02", "Central Office Lift Modernisation", "Central Office", "FY 24-25", 8400000, 7100000, "imran", "open", "In Progress", "2025-05-19", "2025-06-02", "2026-09-12", "Two lifts, one after the other, so that one always runs."],
  ["EU.251060-02", "Westfield Lecture Hall Projectors", "Westfield", "FY 24-25", 2650000, 2650000, "maryam", "open", "Awaiting final invoice", "2025-04-14", "2025-04-28", "2026-08-12", null],
  ["EU.261040-01", "Lakeside Playground Fencing", "Lakeside", "FY 25-26", 3150000, 3150000, "faisal", "open", "In Progress", "2025-11-10", "2025-11-24", "2026-10-05", null],
  ["EU.261050-02", "Eastgate Computer Lab 2", "Eastgate", "FY 25-26", 11800000, 11800000, "zara", "open", "In Progress", "2025-12-15", "2026-01-10", "2026-09-18", null],
  ["EU.261050-05", "Eastgate Access Control Gates", "Eastgate", "FY 25-26", 3400000, 3400000, "zara", "open", "In Progress", "2026-02-16", "2026-03-02", "2026-09-24", null],
  ["EU.261060-01", "Westfield Lab Benches", "Westfield", "FY 25-26", 4600000, 4600000, "maryam", "open", "Design with the department", "2025-09-01", "2025-09-15", "2026-09-18", "The department asked for lower benches for wheelchair users."],
  ["EU.261070-02", "Hostel Kitchen Exhaust", "Hostels", "FY 25-26", 2780000, 2780000, "faisal", "open", "In Progress", "2026-05-11", "2026-05-20", null, null],
  ["ET.263010-03", "Hospital Nurse Call System", "Riverside Hospital", "FY 25-26", 7900000, 6320000, "hira", "open", "No progress", "2026-04-02", "2026-04-20", "2026-09-05", "Ward panels are on hold until the second release."],
  ["ET.260010-01", "Central Office Solar Backup", "Central Office", "FY 25-26", 3600000, 3600000, "imran", "open", "In Progress", "2026-06-02", "2026-06-15", null, null],
  ["EU.261050-04", "Eastgate Sports Hall Lighting", "Eastgate", "FY 25-26", 1950000, 1950000, "zara", "closed", "Closed/PCD Received", "2025-10-20", "2025-11-03", "2026-07-30", "Completion document received on 27 July."],
  ["ET.262020-02", "Hillview Dental X-ray Sensors", "Hillview", "FY 25-26", 4300000, 2150000, "nadia", "open", "In Progress", "2026-06-22", "2026-07-01", "2026-09-28", null],
];
// [code, at, who, words] a message · [code, at, who, "ask", note] status asked · [code, at, who, pct, why] status given
const THREADS = [
  ["ET.243010-05", "2026-09-22T06:00:00Z", "PMO", "Hira, the OPD waiting area has shown no progress since March. Is the new tender out?"],
  ["ET.243010-05", "2026-09-24T08:30:00Z", "fac", "Is the original seating contract still valid, or does the new tender replace it?"],
  ["ET.243010-05", "2026-09-25T07:15:00Z", "hira", "The original contract has lapsed. Procurement publishes the new tender on 20 October; we expect the award in November."],
  ["ET.243010-05", "2026-09-25T09:10:00Z", "PMO", "Thank you. I have put 20 October in our calendar and will look at the tender documents with you on the 19th."],
  ["EU.241040-03", "2026-10-06T05:20:00Z", "PMO", "ask", "Please say how many of the seven tanks hold water now, and when the contractor leaves the site."],
  ["EU.241040-03", "2026-10-08T06:45:00Z", "faisal", 85, "Six of seven tanks hold water since the second test on 6 October. The seventh leaks at the outlet flange; the contractor changes the gasket on 17 October and hands over the same day."],
  ["EU.251010-03", "2026-09-28T05:35:00Z", "PMO", "ask", ""],
  ["EU.251010-03", "2026-09-30T08:05:00Z", "omar", 70, "The wall panels are up and the hall is in use. The ceiling baffles came in the wrong length; the new ones are due on 24 October and take four days to hang."],
  ["EU.251010-03", "2026-10-01T05:15:00Z", "PMO", "Good that the hall is in use. Please send a photo when the baffles hang."],
  ["ET.252010-02", "2026-10-01T05:40:00Z", "PMO", "Nadia, two of the histology microscopes are still not installed. What is holding them up, and when will they be in use?"],
  ["ET.252010-02", "2026-10-02T06:50:00Z", "nadia", "Both have a faulty stage. The vendor has ordered the part from the maker and promises it within ten days."],
  ["ET.252010-02", "2026-10-12T05:25:00Z", "PMO", "ask", "Has the part arrived?"],
  ["ET.252010-02", "2026-10-13T10:25:00Z", "nadia", 95, "22 of 24 microscopes are in daily use. The new stages arrived on Monday; the last two units are installed on 20 October and the department signs the handover the same day."],
  ["EU.251020-04", "2026-10-06T05:10:00Z", "PMO", "ask", "Please confirm the end date of the licences and send the certificate."],
  ["EU.251020-04", "2026-10-09T07:30:00Z", "imran", 100, "The licences run until 30 June 2028 and the certificate is with the PMO since yesterday. Only the completion document is missing; it follows this week."],
  ["ET.250010-02", "2026-09-29T06:10:00Z", "PMO", "ask", "The board will ask about the lifts. Where do they stand?"],
  ["ET.250010-02", "2026-10-01T09:20:00Z", "imran", 60, "Lift 1 runs with its new drive and doors since 22 September. Lift 2 is stripped; its doors are in customs and are fitted in the second half of November."],
  ["EU.261050-02", "2026-09-18T05:50:00Z", "PMO", "Zara, how many of the 40 workstations in Computer Lab 2 are working?"],
  ["EU.261050-02", "2026-09-18T11:05:00Z", "zara", "36 are in use. Four are waiting for replacement power supplies, due at the start of October."],
  ["EU.261050-02", "2026-10-05T05:45:00Z", "PMO", "ask", ""],
  ["EU.261050-02", "2026-10-07T07:40:00Z", "zara", 90, "36 of 40 workstations are in use. The four power supplies arrived on 5 October and are fitted this week; then the lab can be signed off."],
  ["EU.261040-01", "2026-10-05T06:20:00Z", "faisal", "The fence is complete on three sides. The gate frame arrives next week, after that only painting is left."],
  ["EU.261050-05", "2026-09-24T09:05:00Z", "zara", "Two of three gates open with the student card. The third waits for a new foundation, because the old one was cracked."],
  ["EU.261060-01", "2026-09-18T06:15:00Z", "PMO", "Maryam, can the benches be ordered while the department decides on the lower ones?"],
  ["EU.261060-01", "2026-09-18T10:30:00Z", "maryam", "No, the maker wants one drawing for all twelve. The department promised its answer by the end of the month."],
  ["EU.261060-01", "2026-10-12T05:30:00Z", "PMO", "ask", "The end of the month has passed. Please say what was decided and when the benches are ordered."],
  ["ET.263010-03", "2026-10-08T05:50:00Z", "PMO", "ask", "Finance released its answer on 6 October. Can the ward panels go ahead now?"],
  ["ET.262020-02", "2026-10-13T05:15:00Z", "PMO", "ask", "Please say whether the first eight sensors have arrived and which rooms they go to."],
];
// The chat between the PMO and one manager; the last field = the project it is about.
const CHATS = [
  ["hira", "2026-09-05T06:00:00Z", "PMO", "Hira, the nurse call system is marked No progress. What is needed to restart it?", "ET.263010-03"],
  ["hira", "2026-09-05T09:40:00Z", "hira", "The second release is needed for the ward panels. I have sent the request to Finance again.", "ET.263010-03"],
  ["hira", "2026-09-07T05:20:00Z", "PMO", "I spoke to Finance: they need the delivery note of the first lot. Can you attach it today?", "ET.263010-03"],
  ["hira", "2026-09-07T08:55:00Z", "hira", "Sent. All 64 bedside units of the first lot were delivered in June.", "ET.263010-03"],
  ["nadia", "2026-09-28T06:30:00Z", "PMO", "Nadia, please send the delivery note for the dental X-ray sensors when it arrives.", "ET.262020-02"],
  ["nadia", "2026-09-28T10:15:00Z", "nadia", "Will do. The vendor announced the first eight sensors for the second week of October.", "ET.262020-02"],
  ["faisal", "2026-09-30T05:15:00Z", "PMO", "Faisal, a quick word on your older items, please: the Lakeside water tanks and the hostel kitchen exhaust.", null],
  ["faisal", "2026-09-30T10:45:00Z", "faisal", "Water tanks: the contractor repairs the last leaks next week. Kitchen exhaust: the fans are in; the electrical test is on 14 October.", null],
  ["zara", "2026-10-02T06:40:00Z", "PMO", "Zara, two of your older projects could be closed before the board meets in November: Computer Lab 2 and the access gates. What do you need from us?", null],
  ["zara", "2026-10-02T09:25:00Z", "zara", "For the lab nothing. For the gates a word with Facilities would help: the foundation of gate 3 is on their list since August.", "EU.261050-05"],
  ["zara", "2026-10-05T05:55:00Z", "PMO", "Facilities pour it on 22 October. I asked them to call you the day before.", "EU.261050-05"],
  ["maryam", "2026-10-07T07:10:00Z", "maryam", "The final invoice for the lecture hall projectors came today, PKR 265,000. I bring it to you tomorrow with the warranty papers.", "EU.251060-02"],
  ["maryam", "2026-10-07T07:35:00Z", "PMO", "Perfect. With the invoice paid we can close it this month.", "EU.251060-02"],
];
// Work plan of one older project: [phase, task, start, end, done %, planned end when it slipped, owner]
const PLAN = [["Order and delivery", [["Order placed with the vendor", "2026-07-01", "2026-07-10", 100, null, "Purchasing"], ["First eight sensors delivered", "2026-08-15", "2026-10-16", 60, "2026-09-30", "Vendor"], ["Second eight sensors delivered", "2026-11-02", "2026-11-20", 0, null, "Vendor"]]],
  ["Rooms", [["Network points in four clinic rooms", "2026-08-03", "2026-08-28", 100, null, "IT Services"], ["Holders and cable guides fitted", "2026-09-07", "2026-10-23", 50, null, "Facilities"]]],
  ["Start of use", [["Images arrive in the patient record", "2026-10-19", "2026-10-30", 0, null, "IT Services"], ["Training for 24 students and 6 tutors", "2026-11-02", "2026-11-13", 0, null, "Clinic head"], ["Handover to the dental college", "2026-11-30", "2026-11-30", 0, null, "Nadia"]]]];
// Read by the PMO up to: everything except Nadia's status of 13 October.
const READ_TO = { "ET.252010-02": "2026-10-12T05:26:00Z" };

export function buildPast({ uid, PMO, PM, GUESTS }) {
  const who = (k) => (k === "PMO" ? PMO : PM[k] || GUESTS[k]);
  const past_projects = PAST.map(([code, name, campus, fiscal_year, approved_amount, released_amount, pm, status, reason_open, budget_release_date, start_date, last_followed_up, notes]) => ({
    id: uid("9a570001"), code, name, campus, fiscal_year, approved_amount, released_amount, pm_user_id: PM[pm].id, status, reason_open, notes, last_followed_up,
    budget_release_date, start_date, actual_start_date: budget_release_date, end_date: null, revised_end_date: null, actual_end_date: null, created_by: PMO.id, created_at: "2026-09-04T06:00:00Z", updated_at: "2026-09-15T06:00:00Z" }));
  const by = (code) => past_projects.find((p) => p.code === code);
  const past_project_updates = THREADS.map(([code, created_at, w, x, y]) => { const a = who(w), ask = x === "ask", given = typeof x === "number";
    return { id: uid("0b0a0001"), past_project_id: by(code).id, author_id: a.id, author_name: a.full_name, author_role: a.role, kind: ask ? "status_request" : given ? "status" : "message", pct_complete: given ? x : null, justification: given ? y : null,
      body: ask ? (y ? `Status requested\n${y}` : "Status requested") : given ? `Status: ${x}% completed. ${y}` : x, created_at }; });
  const past_pm_messages = CHATS.map(([pm, created_at, w, body, code]) => { const a = who(w); return { id: uid("0b0b0001"), pm_user_id: PM[pm].id, past_project_id: code ? by(code).id : null, author_id: a.id, author_name: a.full_name, author_role: a.role, body, created_at }; });
  for (const p of past_projects) { const d = [...past_project_updates, ...past_pm_messages].filter((m) => m.past_project_id === p.id).map((m) => m.created_at.slice(0, 10)).sort(); if (d.length) p.last_followed_up = d.at(-1); }
  const past_chat_reads = [], mark = (u, thread, read_at) => past_chat_reads.push({ user_id: u.id, thread, read_at });
  for (const p of past_projects) { const m = past_project_updates.filter((x) => x.past_project_id === p.id); if (!m.length) continue; mark(PMO, `project:${p.id}`, READ_TO[p.code] || later(m.at(-1).created_at, 20));
    const mine = Object.values(PM).find((u) => u.id === p.pm_user_id), told = m.filter((x) => x.author_id !== mine.id && x.kind !== "status_request" && x.created_at < "2026-10-08"); if (told.length) mark(mine, `project:${p.id}`, later(told.at(-1).created_at, 90)); }
  for (const k of Object.keys(PM)) { const m = past_pm_messages.filter((x) => x.pm_user_id === PM[k].id); if (!m.length) continue; mark(PMO, `pm:${PM[k].id}`, later(m.at(-1).created_at, 15)); mark(PM[k], `pm:${PM[k].id}`, later(m.at(-1).created_at, 45)); }
  const pp = by("ET.262020-02"), past_project_tasks = []; let so = 0;
  for (const [phase, tasks] of PLAN) { const base = { past_project_id: pp.id, notes: null, created_at: "2026-07-01T06:00:00Z" }, pct = tasks.map((t) => t[3]), st = (p) => (p === 100 ? "done" : p > 0 ? "in_progress" : "not_started");
    const head = { id: uid("7a5c0002"), parent_id: null, name: phase, owner: "Nadia", start_date: null, end_date: null, baseline_start: null, baseline_end: null, pct_complete: 0, is_milestone: false, status: pct.every((x) => x === 100) ? "done" : pct.every((x) => !x) ? "not_started" : "in_progress", sort_order: ++so, updated_at: "2026-10-09T06:00:00Z", ...base };
    past_project_tasks.push(head, ...tasks.map(([name, start_date, end_date, pct_complete, slipped, owner], i) => ({ id: uid("7a5c0002"), parent_id: head.id, name, owner, start_date, end_date, baseline_start: start_date, baseline_end: slipped || end_date, pct_complete, is_milestone: start_date === end_date, status: st(pct_complete), sort_order: i + 1, updated_at: "2026-10-09T06:00:00Z", ...base }))); }
  return { past_projects, past_project_updates, past_pm_messages, past_chat_reads, past_project_tasks };
}
const later = (t, min) => new Date(Date.parse(t) + min * 6e4).toISOString().slice(0, 19) + "Z";
