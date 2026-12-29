// The invented world: the conversations on this year's projects, the updates the PMO asked for with an answer for every
// deliverable, and what has arrived. The answers and the ticks on the Deliverables tab come from the same lines.
import { PCRS } from "./folder.mjs";

// What has arrived: project → { line of the proposal: [day, note] }
export const ARRIVED = {
  A1: { 3: ["2026-10-12", "All 12 on site, counted and leak-tested"], 4: ["2026-10-12", "All 6 tried by the anaesthesia team"], 6: ["2026-09-28", "10 beds, mattresses still in plastic"], 8: ["2026-10-05", "One bent trolley wheel, replaced by 16 October"] },
  A7: { 2: ["2026-09-25", "240 chairs, numbered"], 3: ["2026-09-25", "4 podiums, microphones tested"] },
  A8: { 4: ["2026-09-20", "16 stools in the clinic store"] },
  A9: { 2: ["2026-10-07", "40 seats, still wrapped until the floor is done"] },
};
export const ORDERED = {
  A1: { 1: ["2026-09-11", "Awarded 11 September, 5% advance paid; customs clearance expected by 30 November"], 2: ["2026-09-11", "Ships with the adult simulators"], 5: ["2026-10-13", "Cabling is done; cameras and server are ordered with the second release"], 7: ["2026-10-13", "Works 40% done"] },
  A4: { 1: ["2026-09-02", "Two trial monitors here; the other ten follow after the test"], 2: ["2026-09-16", "20% advance paid; the station is built to order"], 3: ["2026-10-08", "Survey done; test on 21 October"] },
  A5: { 1: ["2026-09-09", "First 90 of 300 here, flash test reports on file; the rest follow block by block"], 3: ["2026-10-02", "Block 1 is up; blocks 2 and 3 cleared by the engineer"] },
  A7: { 1: ["2026-10-01", "180 of 240 here; the last 60 come on 22 October"] },
  A8: { 1: ["2026-09-03", "First chair here as a trial, 20% paid on the other seven; two batches from 26 October"], 2: ["2026-10-06", "60% advance paid, delivery confirmed for November"] },
  A9: { 1: ["2026-10-06", "30% advance paid, counters half built"] },
};
// Updates asked by the PMO. lines = one answer per deliverable, in the order of the tab (the last one of A2 comes from its change request).
export const ASKED = [
  { k: "A2", asked: "2026-10-05T05:30:00Z", note: "The Vice Chancellor visits the library on 19 October. Please say what will be ready to see by then.", at: "2026-10-06T08:20:00Z", by: "omar", overall: "on_track", pct: 48,
    body: "The second floor has turned from a bare floor into a room students already ask about. The first six pods and all screens are in place, but stay locked until the electrical works are finished. The contractor started on 1 October and does the noisy work before nine in the morning, so the reading hall below stays quiet. For the visit on 19 October two pods will have power. I still need the library committee to choose the seat fabric; without it the pods open with the grey covers of the maker.",
    lines: [["ordered", "First 6 of 12 in place, door frame of pod 4 painted again; the other 6 come with the next release"], ["arrived", "6 screens on the wall, network follows"], ["ordered", "One kiosk chosen and reserved with the maker, due in December"], ["ordered", "Contractor on site since 1 October, about half done"], ["ordered", "Panels hang in the quiet zone; tables and chairs come with the second lot of pods"], ["ordered", "Trial booth ordered on 14 September, the other 4 follow; all due 10 December"]] },
  { k: "A3", asked: "2026-10-06T05:40:00Z", note: "Please include the date of the cut-over and what could move it.", at: "2026-10-07T09:10:00Z", by: "imran", overall: "at_risk", pct: 70,
    body: "The new core has been running beside the old one since 19 September without a fault. The cut-over is fixed for 14 and 15 November with the examinations office. At risk is only the part nobody had on the plan: ten wiring closets with switches from 2012 that cannot talk to the new core. I am writing the change request; if they are ordered by 22 October, the finish on 30 November holds.",
    lines: [["arrived", "Both switches run beside the old core"], ["ordered", "6 of 10 delivered and installed, the last 4 come before the cut-over"], ["not_yet", "Cut-over on 14 and 15 November"]] },
  { k: "A6", asked: "2026-10-12T05:35:00Z", note: "", at: "2026-10-13T06:50:00Z", by: "faisal", overall: "on_track", pct: 88,
    body: "Sixteen of 24 washrooms are finished. The snag round of Monday found nine small points, five are already closed. The last wall on floor 3 is tiled by 19 October, then the same round follows there. Residents of floor 2 move back on 21 October and the whole block is ready on 31 October as planned.",
    lines: [["arrived", "All fittings in, three basins on floor 3 still to connect"], ["ordered", "Floors 1 and 2 done, last wall of floor 3 by 19 October"], ["arrived", "Pressure test passed on 2 October, drains filmed"], ["arrived", "All twelve run, one cover missing"]] },
  { k: "A8", asked: "2026-10-14T06:20:00Z", note: "Please say which clinic days are affected when the first two chairs change, and whether the compressor room is ready." },
];
const FIRST_ARRIVED = { A2: { 2: "2026-09-15" }, A3: { 1: "2026-08-30" }, A6: { 1: "2026-09-12", 3: "2026-10-02", 4: "2026-10-08" } };
/** Status, day and note of a deliverable: line of the proposal, or "pcr" for the line of a change request. */
export function lineState(k, n) {
  const u = ASKED.find((x) => x.k === k && x.lines);
  if (u) { const i = n === "pcr" ? u.lines.length - 1 : n - 1, [s, note] = u.lines[i], first = FIRST_ARRIVED[k]?.[n]; return s === "arrived" ? ["delivered", first || u.at.slice(0, 10), note] : s === "ordered" ? ["ordered", u.at.slice(0, 10), note] : ["not_started", null, note]; }
  const a = ARRIVED[k]?.[n], o = ORDERED[k]?.[n];
  return a ? ["delivered", a[0], a[1]] : o ? ["ordered", o[0], o[1]] : ["not_started", null, null];
}

// Conversations: [project, first post [at, who, words], replies]. unread = the PMO has not opened it yet.
const TALK = [
  ["A1", ["2026-09-12T06:10:00Z", "nadia", "The award letter for the simulators went out yesterday. With the 5% advance paid, MedSim plans to ship in the second week of October."], [["2026-09-12T08:30:00Z", "PMO", "Good news. Please add the shipping date to the work plan as soon as you have it in writing."]]],
  ["A1", ["2026-10-07T05:15:00Z", "PMO", "Nadia, the work plan shows the simulators past their baseline date. Please confirm the customs date and what is on site now."], [
    ["2026-10-14T11:40:00Z", "nadia", "Beds, furniture and all the task trainers are on site, 4 of 8 items. The simulators left the port on 9 October; customs clearance is now expected by 30 November, 20 days after the baseline. Installation is planned again so that the handover on 29 December still holds.", "unread"],
    ["2026-10-14T11:46:00Z", "nadia", "Medical gas and electrical works are about 40% done. The contractor adds a second shift from Monday.", "unread"]]],
  ["M1", ["2026-10-06T07:00:00Z", "PMO", "Hira, PKR 3.5M was released for the pharmacy robot while the project is still at MT review. What does it cover?"], [["2026-10-13T09:20:00Z", "hira", "The vendor's site survey and the design of the power line, which senior management asked for before the final decision. No equipment is ordered until the approval.", "unread"]]],
  ["A7", ["2026-10-11T06:10:00Z", "PMO", "Zara, the planned finish of 10 October has passed. When does the last batch of furniture arrive?"], [["2026-10-14T06:05:00Z", "zara", "The last 60 desks come on 22 October. For the examinations from the 19th we use the 180 new desks and 60 from the classrooms, so every candidate has a seat.", "unread"]]],
  ["A2", ["2026-09-16T10:10:00Z", "omar", "The first six pods and all the screens arrived yesterday and passed the inspection. Only the door frame of pod 4 needs new paint. The other six pods follow with the next release."], [["2026-09-17T05:20:00Z", "PMO", "Thank you, the report is in Documents. Are the electrical works still starting on 1 October?"], ["2026-09-17T07:45:00Z", "omar", "Yes. Before nine in the morning only, so the reading hall stays quiet."]]],
  ["A2", ["2026-09-23T09:00:00Z", "vc", "I walked through the second floor today. It will be the best room on this campus. Can the library committee settle the fabric this month?"], [["2026-09-24T06:15:00Z", "omar", "Three samples are with the committee. It meets on 21 October."]]],
  ["A3", ["2026-09-16T06:00:00Z", "imran", "The survey for the cut-over found ten more closets that need new access switches. They are not on the old plan."], [["2026-09-16T08:40:00Z", "PMO", "Noted. Please send the cost, so that we see whether the installation line can carry it."], ["2026-10-13T08:05:00Z", "imran", "It cannot: ten switches come to PKR 1,150,000. The change request is in Documents."]]],
  ["A5", ["2026-10-02T07:20:00Z", "nadia", "The first 90 of 300 panels are here, enough for block 1. It was cleared from the old drawings, so its frames and first rows are up. Blocks 2 to 4 wait for the structural engineer, who comes on 8 October."], [["2026-10-02T09:00:00Z", "PMO", "Thanks. Please share the engineer's note when you have it."], ["2026-10-12T08:40:00Z", "nadia", "It is in Documents. Blocks 1 to 3 are safe. Block 4 needs two steel beams, about PKR 420,000 and ten working days."], ["2026-10-13T05:25:00Z", "PMO", "Then go on with 2 and 3 now. Let us look at block 4 together on Thursday."]]],
  ["A4", ["2026-10-05T06:45:00Z", "PMO", "Hira, the ICU monitors are behind plan. Is the integration test booked?"], [["2026-10-05T10:30:00Z", "hira", "Booked for 21 October with the vendor's engineers. The other ten monitors ship after the test has passed."], ["2026-10-07T10:20:00Z", "hira", "The test plan is in Documents: five tests, and what must happen in each."]]],
  ["A13", ["2026-10-03T08:00:00Z", "hira", "Four of five theatres have the new lights and are handed over. Theatre 5 is booked for the night of 18 October."], [["2026-10-03T09:15:00Z", "ed", "The surgeons told me about the light in theatre 3 before I read it here. Well done."]]],
  ["A6", ["2026-10-09T05:30:00Z", "PMO", "Faisal, is Block C on track for 31 October?"], [["2026-10-09T08:15:00Z", "faisal", "Yes. Floors 1 and 2 are tiled and fitted. On floor 3 the basins are in and the last wall is half done."]]],
  ["A8", ["2026-09-21T07:40:00Z", "nadia", "The 16 stools are in. The first new chair stands unwrapped in bay 3 as a fitting trial; the other seven come in two batches, the first on 26 October."], [["2026-09-21T09:05:00Z", "PMO", "Good. Please show the clinic staff the trial chair before the batch arrives, so that the height and the lamp side are settled."], ["2026-09-28T10:00:00Z", "nadia", "Done. All six tutors tried it. The lamp goes to the left side on every chair."]]],
  ["A9", ["2026-10-06T07:40:00Z", "imran", "The counters are half built and stay under film until the floor is done. The 40 seats arrive tomorrow."], [["2026-10-06T08:20:00Z", "PMO", "Please keep three counters open until the applicants of the late round are through."], ["2026-10-06T09:00:00Z", "imran", "They stay open. We work on the other half first."]]],
  ["A10", ["2026-10-12T09:10:00Z", "maryam", "The first hood, on loan from the maker, and the crates with the ducts arrived this morning. We try the fit in lab 2 before the other seven are shipped."], [["2026-10-12T10:05:00Z", "PMO", "Good idea. Please check the duct towards the lecture hall as well, that is the open risk."]]],
  ["A11", ["2026-10-08T06:30:00Z", "faisal", "35 of 46 cameras are running: gates, car park, library and labs. The eleven at the hostel approach still wait for Student Affairs."], [["2026-10-08T07:50:00Z", "fac", "I take it to the Dean of Students this week. Which paper shows the angles?"], ["2026-10-08T08:10:00Z", "faisal", "The camera plan in Documents, table on page 1. No camera looks at a window."]]],
  ["A12", ["2026-10-08T10:20:00Z", "PMO", "Approved today. Zara, the survey with the vendor can start; the release follows with the award."], [["2026-10-09T05:45:00Z", "zara", "The survey is on 20 October. I ask the vendor to look at the ceiling grid first, because that is our main risk."]]],
  ["E1", ["2026-09-29T08:45:00Z", "PMO", "The roof works are approved. Please agree the start with the contractor for the dry weeks."], [["2026-09-30T06:20:00Z", "faisal", "He starts on 16 November. The covers stay on the two worst spots until then."]]],
  ["D2", ["2026-09-30T07:10:00Z", "df", "The review asks for a second quotation for the generator overhaul. Is it coming?"], [["2026-10-01T06:35:00Z", "hira", "By Monday. The weekly load test went well last night: four hours at 80% of full load."], ["2026-10-06T05:25:00Z", "PMO", "Both quotations are with Finance since this morning."]]],
  ["N3", ["2026-09-11T11:30:00Z", "PMO", "The laundry proposal went back today. Two quotations are missing and a word on the steam supply."], [["2026-10-13T08:50:00Z", "hira", "Sent again with two quotations. The boiler test is booked for 26 October, and the business plan says what happens if the steam is not enough."]]],
  ["N13", ["2026-09-22T07:00:00Z", "imran", "Battery check of this month: 61% of the original capacity, 4 points less than in August. The proposal should not wait until the new year."], [["2026-09-23T05:15:00Z", "PMO", "Agreed. Please send it by 20 October; I keep a place in the November review."]]],
  ["S2", ["2026-10-12T07:15:00Z", "nadia", "The proposal for the X-ray unit is with the PMO since this morning, with three quotations. The shielding drawing went to the regulator on 28 September."], [["2026-10-12T09:35:00Z", "PMO", "Opened, and every check is green. I take it to the meeting on Thursday."]]],
  ["M5", ["2026-10-01T09:40:00Z", "vc", "When do the wards move out for the refurbishment, and where do the patients go?"], [["2026-10-02T06:05:00Z", "hira", "Ward 3 moves to the old day clinic in January; ward 4 follows when 3 is back. No bed is lost."]]],
  ["I1", ["2026-10-01T06:30:00Z", "PMO", "The third running bill of the basement is paid. The consultant counts nine damp points, down from 51 in July."], [["2026-10-01T10:15:00Z", "df", "Please keep the floor works back until the north wall has been dry for two weeks."], ["2026-10-02T05:30:00Z", "PMO", "Agreed. The next look is on 12 October; the floor starts on the 20th at the earliest."]]],
];

export function buildUpdates({ uid, byKey, PMO, PM, GUESTS, project_deliverables }) {
  const comments = [], who = (k) => (k === "PMO" ? PMO : PM[k] || GUESTS[k]), reads = [];
  const post = (k, at, w, body, parent, read, extra = {}) => { const a = who(w), c = { id: uid("c0aa0001"), project_id: byKey(k).id, parent_id: parent, author_id: a.id, author_name: a.full_name, author_role: a.role, body, kind: "comment", data: null, is_read_by_pmo: a.role === "pmo" ? true : read, created_at: at, updated_at: at, ...extra }; comments.push(c); return c; };
  for (const [k, [at, w, body, f], replies] of TALK) { const q = post(k, at, w, body, null, f !== "unread"); for (const [a2, w2, b2, f2] of replies) post(k, a2, w2, b2, q.id, f2 !== "unread"); }
  for (const u of ASKED) { post(u.k, u.asked, "PMO", u.note ? `Update requested\n${u.note}` : "Update requested", null, true, { kind: "update_request" });
    if (!u.lines) continue;
    const mine = project_deliverables.filter((d) => d.project_id === byKey(u.k).id).sort((a, b) => a.sort_order - b.sort_order);
    if (mine.length !== u.lines.length) throw new Error(`update of ${u.k}: ${u.lines.length} answers for ${mine.length} deliverables`);
    post(u.k, u.at, u.by, u.body, null, true, { kind: "update", data: { overall: u.overall, pct: u.pct, lines: mine.map((d, i) => ({ id: d.id, status: u.lines[i][0], comment: u.lines[i][1] })) } }); }
  comments.sort((a, b) => a.created_at.localeCompare(b.created_at));
  // Read markers of the three people a visitor can be. The PMO has four answers left to open, Nadia one request, Sana the last days.
  const mark = (u, c) => reads.push({ user_id: u.id, comment_id: c.id, read_at: c.created_at });
  for (const c of comments) { if (c.author_id !== PMO.id && c.is_read_by_pmo) mark(PMO, c);
    if (c.author_id !== PM.nadia.id && c.created_at < "2026-10-14" && byKey_pm(byKey, c.project_id, PM.nadia)) mark(PM.nadia, c);
    if (c.author_id !== GUESTS.fac.id && c.created_at < "2026-10-12") mark(GUESTS.fac, c); }
  return { comments, comment_reads: reads };
}
let mineOf = null;
const byKey_pm = (byKey, id, u) => { mineOf ||= new Set(["A1", "A5", "A8", "N1", "N19", "E3", "S2"].map((k) => byKey(k).id)); void u; return mineOf.has(id); };
void PCRS;
