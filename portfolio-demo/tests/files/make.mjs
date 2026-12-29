// Makes the project lists that tests/import.mjs brings into the demo, written the way visitors keep them. Everything is invented.
//   node tests/files/make.mjs        (writes the files beside this script)
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFileSync } from "node:fs";

const here = dirname(fileURLToPath(import.meta.url)), XLSX = createRequire(join(here, "../../package.json"))("xlsx");
const day = (s) => { const [y, m, d] = s.split("-").map(Number); return { t: "n", v: Math.round(Date.UTC(y, m - 1, d) / 864e5) + 25569, z: "dd mmm yyyy" }; };
const amount = (v, z = "#,##0") => ({ t: "n", v, z }), pct = (v) => ({ t: "n", v, z: "0%" });
const sheet = (rows, { merges = [], widths } = {}) => {
  const ws = XLSX.utils.aoa_to_sheet(rows.map((r) => r.map((c) => (c && typeof c === "object" ? null : c))));
  rows.forEach((r, i) => r.forEach((c, j) => { if (c && typeof c === "object") ws[XLSX.utils.encode_cell({ r: i, c: j })] = c; }));
  ws["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length - 1, c: Math.max(...rows.map((r) => r.length)) - 1 } });
  if (merges.length) ws["!merges"] = merges.map(XLSX.utils.decode_range);
  if (widths) ws["!cols"] = widths.map((wch) => ({ wch }));
  return ws;
};
const book = (name, sheets) => {
  const wb = XLSX.utils.book_new();
  for (const [title, ws] of sheets) XLSX.utils.book_append_sheet(wb, ws, title);
  writeFileSync(join(here, name), XLSX.write(wb, { type: "buffer", bookType: "xlsx", compression: true }));
};
const text = (name, body) => writeFileSync(join(here, name), body);

// 1. A tidy list: one row of clear headings, whole amounts, real dates.
book("1-tidy.xlsx", [["Projects", sheet([
  ["Project ID", "Project Name", "Site", "Department", "Project Manager", "Stage", "Priority", "Budget (USD)", "Approved Budget (USD)", "Actual Cost (USD)", "Start Date", "End Date", "% Complete", "Notes"],
  ["BK-101", "Bakery Line 2 Oven", "Ashford", "Production", "Lena Hollis", "Approved", "High", amount(420000), amount(410000), amount(180000), day("2026-07-06"), day("2026-12-18"), 45, "Oven on site, gas work next"],
  ["BK-102", "Cold Store Extension", "Ashford", "Logistics", "Omar Reid", "Approved", "High", amount(860000), amount(850000), amount(310000), day("2026-07-20"), day("2027-03-31"), 30, ""],
  ["BK-103", "Flour Silo Replacement", "Ashford", "Production", "Lena Hollis", "Finance review", "Medium", amount(275000), null, null, day("2026-11-02"), day("2027-02-26"), 0, "Two quotations received"],
  ["BK-104", "Loading Bay Doors", "Dunmore", "Logistics", "Omar Reid", "Closed", "Medium", amount(96000), amount(92000), amount(90500), day("2026-07-01"), day("2026-09-11"), 100, "Handed over 10 September"],
  ["BK-105", "Packing Robots", "Dunmore", "Production", "Grace Tindall", "Management review", "High", amount(1250000), null, null, day("2027-01-11"), day("2027-06-25"), 0, ""],
  ["BK-106", "Staff Canteen Refit", "Dunmore", "Facilities", "Grace Tindall", "Approved", "Low", amount(140000), amount(135000), amount(20000), day("2026-09-14"), day("2026-11-27"), 15, ""],
  ["BK-107", "Roof Solar Panels", "Kelbrook", "Facilities", "Tomas Weir", "Approved", "Medium", amount(530000), amount(520000), null, day("2026-10-26"), day("2027-04-30"), 0, "Starts after the harvest peak"],
  ["BK-108", "Water Treatment Upgrade", "Kelbrook", "Facilities", "Tomas Weir", "Not submitted", "Low", amount(310000), null, null, day("2027-02-01"), day("2027-06-18"), 0, ""],
  ["BK-109", "Forklift Charging Points", "Kelbrook", "Logistics", "Omar Reid", "Submitted", "Medium", amount(74000), null, null, day("2026-12-01"), day("2027-01-29"), 0, ""],
  ["BK-110", "Quality Laboratory", "Ashford", "Quality", "Lena Hollis", "Approved", "High", amount(390000), amount(390000), amount(350000), day("2026-07-01"), day("2026-10-09"), 85, "One inspection left"],
  ["BK-111", "Warehouse Racking", "Dunmore", "Logistics", "Grace Tindall", "Closed", "Low", amount(118000), amount(118000), amount(121500), day("2026-07-08"), day("2026-08-28"), 100, ""],
  ["BK-112", "Site Security Cameras", "Kelbrook", "Facilities", "Tomas Weir", "Executive review", "Medium", amount(66000), null, null, day("2026-12-07"), day("2027-02-12"), 0, ""],
], { widths: [12, 28, 12, 14, 18, 18, 10, 14, 20, 18, 14, 14, 12, 34] })]]);

// 2. A working file: cover sheet, title lines, headings in two rows, areas with sub-totals, a grand total, footnotes, own words for the status.
book("2-messy.xlsx", [
  ["Cover", sheet([["Estates capital works"], ["Prepared for the September review"], [], ["Contents"], ["1", "Works programme"], ["2", "Rates used"]])],
  ["Works", sheet([
    ["Estates capital works programme"],
    ["Status at 30 September 2026", null, null, null, null, "All amounts in USD thousands"],
    [],
    ["Ref", "Works", "Building", "Lead", "Status", "Budget", null, null, "Programme", null, "Done", "Comments"],
    [null, null, null, null, null, "Requested", "Approved", "Spent", "Start", "Finish", null, null],
    ["North area"],
    ["N1", "Boiler house renewal", "Harbour Hall", "Sam Carter / Priya Shah", "In progress (60%)", 640, 600, 355, day("2026-07-13"), day("2026-12-11"), pct(0.6), "Second boiler arrives in October"],
    ["N2", "Lift modernisation", "Harbour Hall", "Sam Carter", "3. Tender", 210, 205, null, day("2026-11-16"), day("2027-03-26"), pct(0), ""],
    ["N3", "Fire doors", "Mill House", "TBC", "Planned", 88, null, null, day("2027-01-18"), day("2027-03-05"), pct(0), "*"],
    ["Sub-total North", null, null, null, null, 938, 805, 355],
    ["South area"],
    ["S1", "Lecture room seating", "Orchard Court", "Priya Shah", "Complete", 130, 126, 124.5, day("2026-07-06"), day("2026-08-21"), pct(1), "Finished before term"],
    ["S2", "Data centre cooling", "Orchard Court", "Joel Marsh", "Delayed", 475, 470, 290, day("2026-07-01"), day("2026-10-02"), pct(0.55), "Chiller delivered late"],
    ["S3", "Car park lighting", "Orchard Court", "Joel Marsh", "On hold", 54, null, null, null, null, null, "Waiting for the survey"],
    ["S4", "Roof insulation", "Mill House", "Priya Shah", "Under review", 162, null, null, day("2027-02-08"), day("2027-05-28"), pct(0), ""],
    ["Sub-total South", null, null, null, null, 821, 596, 414.5],
    [],
    ["Total programme", null, null, null, null, 1759, 1401, 769.5],
    [],
    ["* subject to the listed building consent"],
    ["Contact the estates office with questions about this list"],
  ], { merges: ["F4:H4", "I4:J4", "A4:A5", "B4:B5", "C4:C5", "D4:D5", "E4:E5", "K4:K5", "L4:L5", "A1:F1"], widths: [16, 26, 16, 24, 18, 12, 12, 12, 14, 14, 8, 34] })],
  ["Rates", sheet([["Currency", "Rate"], ["USD", 1], ["GBP", 0.8]])],
]);

// 3. A road programme from a European system: semicolons, decimal commas, thousands, a totals row.
text("3-thousands.csv", "\ufeff" + `Works No.;Road scheme;District;Budget (USD '000);Spent to date (USD '000);Start;Finish;% done;Status
R-201;Mill Road resurfacing;Easton;1.250,5;812,4;01.07.2026;30.11.2026;65;In progress
R-202;Canal Bridge bearings;Easton;3.400,0;0,0;02.11.2026;28.05.2027;0;Contract awarded
R-203;Station Square paving;Westbrook;985,0;985,0;06.07.2026;25.09.2026;100;Completed
R-204;Hill Lane drainage;Westbrook;640,75;120,0;14.09.2026;18.12.2026;20;In progress
R-205;School Street crossings;Northgate;215,0;0,0;11.01.2027;26.02.2027;0;Proposed
R-206;Ring Road signals;Northgate;2.075,0;1.310,0;01.07.2026;02.10.2026;70;Behind schedule
R-207;Market Place lighting;Easton;158,25;0,0;18.01.2027;12.03.2027;0;Pending approval
TOTAL;;;8.724,5;3.227,4;;;;
`);

// 4. Another currency on two sheets, day-first dates as text, amounts typed as £1.2m, a health column with colours.
const ward = (rows) => sheet([["Scheme Ref", "Scheme Name", "Hospital", "Scheme Manager", "Phase", "Capital Cost", "Paid to date", "Start on site", "Planned completion", "Progress %", "RAG"], ...rows], { widths: [12, 30, 18, 20, 16, 14, 14, 14, 18, 12, 8] });
const gbp = (v) => amount(v, "[$£-809]#,##0");
book("4-pounds.xlsx", [
  ["Schemes", ward([
    ["W-01", "Ward 4 refurbishment", "St Brannock", "Nina Aldous", "On site", gbp(780000), gbp(402000), "13/07/2026", "18/12/2026", 0.52, "Green"],
    ["W-02", "MRI suite", "St Brannock", "Nina Aldous", "Design", "£2.4m", null, "11/01/2027", "25/06/2027", 0, "Green"],
    ["W-03", "Pharmacy robot", "Queensmead", "Peter Lusk", "Procurement", gbp(365000), null, "02/11/2026", "26/03/2027", 0, "Amber"],
    ["W-04", "Chapel roof repair", "Queensmead", "Peter Lusk", "Handed over", gbp(91500), gbp(91500), "06/07/2026", "28/08/2026", 1, "Green"],
  ])],
  ["Schemes later", ward([
    ["W-05", "Theatre ventilation", "Queensmead", "Ada Finch", "Construction", gbp(1140000), gbp(610000), "01/07/2026", "30/09/2026", 0.61, "Red"],
    ["W-06", "Car park deck", "St Brannock", "Ada Finch", "Feasibility", "£1.05m", null, "01/03/2027", "30/06/2027", 0, "Amber"],
  ])],
  ["Lists", sheet([["Phase", "RAG"], ["On site", "Green"], ["Design", "Amber"]])],
]);

// 5. No IDs, dates in American order, months and quarters, percent signs, amounts with a dollar sign, a line break in a cell.
text("5-dates-as-text.csv", `Store Name,Project Type,Contract Value,Kick-off,Start Date,Opening Date,Progress,Status,Owner,Comments
Fairmount 12,Refit,"$185,000",yes,07/15/2026,10/30/2026,75%,Under way,Dana Whitlock,"Shelving next week
then signage"
Fairmount 18,New store,"$1,250,000",no,Nov 2026,Jun 2027,0%,Planned,Dana Whitlock,
Cedar Mall 3,Refit,"$240,000",yes,08/03/2026,09/25/2026,100%,Done,Marcus Yee,"Opened on time, small snags"
Cedar Mall 9,Relocation,"$610,000",yes,Q3 2026,Q1 2027,40%,Under way,Marcus Yee,
Lakeview 2,New store,"$980,000",no,,,0%,Idea,,"Lease not signed"
Lakeview 5,Refit,"$132,500",yes,July 20 2026,"October 9, 2026",60%,Delayed,Rosa Klein,
`);

// 6. A long list: 300 projects, 12 plants, 18 managers, no stage column (progress and cost say what has begun), amounts without a unit.
const PLANTS = ["Alderton", "Brackley Dock", "Coldwater", "Denholm", "Eastmoor", "Fenwick", "Glenrothay", "Highmarsh", "Inverleigh", "Jarrow Point", "Kingsferry", "Lowbridge"];
const WORK = ["Pump replacement", "Control room upgrade", "Tank inspection", "Switchgear renewal", "Pipeline section", "Filter house", "Access road", "Gas detection", "Office refit", "Cooling tower", "Laboratory bench", "Workshop crane", "Fire main",
  "Storm drain", "Conveyor drive", "Compressor overhaul", "Battery room", "Weighbridge", "Lighting renewal", "Storage racks", "Pressure vessel", "Network cabinet", "Boiler tubes", "Roof repair", "Fence line"];
const PEOPLE = ["Ada Finch", "Ben Orrell", "Carla Nunn", "Dev Malik", "Edie Rowan", "Finn Castell", "Greta Holm", "Hugo Lind", "Isla Marr", "Jonas Peel", "Kira Voss", "Liam Tarn", "Mona Frey", "Nils Aker", "Orla Dunn", "Pavel Ruck", "Rhea Stone", "Seth Bright"];
let seed = 20261015;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648), pick = (list) => list[Math.floor(rnd() * list.length)];
const monthDay = (n) => { const d = new Date(Date.UTC(2026, 6, 1) + n * 864e5); return d.toISOString().slice(0, 10); };
book("6-large.xlsx", [["Plan", sheet([
  ["No.", "Project No", "Project Title", "Plant", "Division", "Responsible Engineer", "Priority", "Total Budget", "Cost to date", "Planned Start", "Planned Finish", "% Completed"],
  ...Array.from({ length: 300 }, (_, i) => {
    const plant = PLANTS[i % 12], budget = Math.round((20 + rnd() * rnd() * 2400)) * 1000, from = Math.floor(rnd() * 300), last = from + 40 + Math.floor(rnd() * 160), passed = from < 100;
    const done = !passed ? 0 : last < 106 ? (rnd() < 0.8 ? 100 : 90) : Math.min(95, Math.round((106 - from) / (last - from) * 100 * (0.6 + rnd() * 0.6)));
    return [i + 1, `P${1001 + i}`, `${pick(WORK)} ${plant} ${1 + Math.floor(i / 12)}`, plant, pick(["Operations", "Maintenance", "Safety", "Energy"]), pick(PEOPLE), 1 + Math.floor(rnd() * 3), amount(budget),
      done ? amount(Math.round(budget * done / 100 * (0.85 + rnd() * 0.3) / 100) * 100) : null, day(monthDay(from)), day(monthDay(last)), done];
  }),
], { widths: [6, 12, 34, 16, 14, 22, 9, 14, 14, 14, 14, 12] })]]);

// 7. Euro only, German headings.
text("7-euro.csv", `Projektnummer;Projektname;Standort;Projektleiter;Status;Kosten (EUR);Ist-Kosten (EUR);Beginn;Ende;Fortschritt
H-11;Neue Werkhalle;Nordhafen;Jana Vogt;Im Bau;2.450.000;1.120.000;01.07.2026;30.04.2027;42
H-12;Photovoltaik Dach;Nordhafen;Jana Vogt;Geplant;380.000;;01.02.2027;28.05.2027;0
H-13;Kantine Umbau;Talstadt;Emil Brandt;Abgeschlossen;215.000;209.500;06.07.2026;18.09.2026;100
Summe;;;;;3.045.000;1.329.500;;;
`);
// 8. One column names its currency, the other does not: both are US dollars, whatever currency the portal shows.
text("8-one-currency.csv", `Project ID,Project Name,Site,Project Manager,Status,Budget (USD),Paid to date,Start,Finish,% done
CP-1,Car park,Millfield,Ida Brook,Completed,95000,95000,2026-07-06,2026-09-18,100
CP-2,Boiler room,Millfield,Ida Brook,In progress,240000,110000,2026-07-13,2026-12-18,50
CP-3,Canteen kitchen,Overton,Ravi Stone,In progress,410000,180000,2026-08-03,2027-01-29,45
`);

// 9. "Approved" with amounts, no managers, and the faults that real lists have: an ID twice, an amount below zero, a finish before its start.
text("9-faults.csv", `Project ID,Project Name,Site,Budget,Approved,Contingency,Start,Finish,% done
NB-001,North platform canopy,Northgate,2450000,2400000,50000,2026-07-06,2027-03-26,30
NB-002,Ticket hall lighting,Northgate,310000,,10000,2026-12-07,2027-02-26,0
NB-003,Signal box roof,Southend,185000,180000,5000,2026-08-03,2026-11-27,55
W-04,Footbridge repair,Southend,96000,96000,,2026-09-07,2026-12-11,20
NB-005,Depot wash plant,Eastfield,640000,600000,20000,2026-07-20,2027-01-29,40
W-04,Waiting room heating,Eastfield,58000,,,2027-01-11,2027-02-26,0
NB-007,Refund from the old lift contract,Eastfield,"(12,000)",,,2027-02-01,2027-03-26,0
NB-008,Cycle stands,Northgate,42000,,,2027-05-28,2027-03-01,0
`);

// 10. "Approved" with yes and no, amounts in a currency the demo has no rate for.
text("10-yes-no.csv", `Project ID,Project Name,Site,Project Manager,Budget (CHF),Approved
A-1,Library shelves,Seeblick,Mara Keller,120000,Yes
A-2,Gym floor,Seeblick,Mara Keller,85000,No
A-3,Lift control,Bergtal,Jon Frei,230000,yes
`);

// 11. An OpenDocument file (LibreOffice): percentages, dollar signs and an amount of a currency nobody else in the list uses.
{
  const ws = sheet([
    ["Project ID", "Project Name", "Site", "Project Manager", "Status", "Budget", "Spent", "Start", "Finish", "% Complete"],
    ["0071", "Harbour crane", "West Quay", "Ines Falk", "In progress", { t: "n", v: 640000, z: '"$"#,##0' }, { t: "n", v: 215000, z: '"$"#,##0' }, day("2026-07-06"), day("2027-01-29"), pct(0.35)],
    ["0072", "Ferry gangway", "West Quay", "Ines Falk", "Planned", { t: "n", v: 185000, z: '"$"#,##0' }, null, day("2026-12-07"), day("2027-03-26"), pct(0)],
    ["0073", "Buoy workshop", "Lighthouse Point", "Theo Marsh", "Completed", { t: "n", v: 92500, z: '"$"#,##0' }, { t: "n", v: 91000, z: '"$"#,##0' }, day("2026-07-13"), day("2026-09-18"), pct(1)],
  ]);
  for (const k of Object.keys(ws)) if (ws[k]?.z) ws[k].w = XLSX.SSF.format(ws[k].z, ws[k].v);
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Harbour works");
  writeFileSync(join(here, "11-open-document.ods"), XLSX.write(wb, { type: "buffer", bookType: "ods", compression: true }));
}

// 12. A register with gaps in its first row, a row of formats under the headings, a contract sum beside the approved budget and projects
// whose names begin like a line with totals.
book("12-gaps.xlsx", [["Register", sheet([
  ["Project ID", "Project Name", "Site", "Approved Budget", "Contract Value", "Status", "Start", "Finish", "Charter"],
  [null, null, null, "USD K", "USD K", null, "dd/mm/yyyy", "dd/mm/yyyy", "Yes/No"],
  [null, "Total station survey kit", null, 48, 51, null, null, null, "No"],
  ["SV-02", "Totem signs", "Brookfield", 36, 35, "Approved", "06/07/2026", "18/12/2026", "Yes"],
  ["SV-03", "Total rebuild of the gate house", "Brookfield", 310, 296, "Approved", "13/07/2026", "26/03/2027", "Yes"],
  ["SV-04", "Average speed cameras", "Larkhill", 122, 118, "Approved", "03/08/2026", "29/01/2027", "Yes"],
  ["Total", null, null, 516, 500, null, null, null, null],
])]]);

// 13. Swiss francs beside US dollars: the demo has no rate for francs, so they are named and left out.
text("13-two-currencies.csv", `Project ID,Project Name,Site,Status,Budget (USD),Budget in Swiss francs,Spent (USD)
Z-1,Tram shelter,Seeblick,In progress,150000,,40000
Z-2,Cable car cabin,Bergtal,In progress,CHF 90'000,,12000
Z-3,Ski lift motor,Bergtal,Planned,"SFr. 210'000",,
Z-4,Ticket gates,Seeblick,Planned,64000,,
`);

// 14. Only names and budgets, with the lines people put above and below a list, and a total of each place named after the place.
text("14-thin.csv", `Investment wishes 2027
Prepared by,Ann Lee
Source: finance office
Project,Place,Budget (USD)
Note taking tablets,Elmwood,38000
Swimming pool cover,Elmwood,62000
Elmwood,,100000
Source separation bins,Ferndale,17500
Version control for drawings,Ferndale,24000
Ferndale,,41500
4 projects,,141500
Approved by,Ben Orr,
Page 1 of 1,,
`);

// 15. Unicode text as Excel saves it, without its mark: tabs, thousands in words.
writeFileSync(join(here, "15-unicode.txt"), Buffer.from("Figures in thousands of US dollars\r\nProject No.\tProject Name\tCity\tProject Mgr\tBudget 2026/27\tActual spend\tExpected finish\tOverall progress (%)\r\nK-1\tCafé kitchen\tMoorgate\tZoë Lind\t84\t21\t18 Dec 2026\t25\r\nK-2\tPérgola garden\tMoorgate\tZoë Lind\t31.5\t\t26 Feb 2027\t0\r\n", "utf16le"));

// 16. Work without a planned start: what stands in for it, project by project.
text("16-no-starts.csv", `Project ID,Project Name,Site,Status,Budget (USD),Start,Finish,Released on,% done
Q-1,Quarry road,Stonefield,Completed,120000,,2026-08-28,2026-07-06,100
Q-2,Crusher belt,Stonefield,Completed,64000,,2026-09-11,,100
Q-3,Dust filter,Stonefield,In progress,88000,2026-12-01,2027-02-26,,10
Q-4,Weigh house,Stonefield,In progress,45000,2026-07-20,2026-12-18,,40
`);

// 17. French headings and words, decimal commas.
text("17-french.csv", `N° projet;Nom du projet;Ville;Responsable;Statut;Montant (EUR);Dépensé (EUR);Date de début;Date de fin;Avancement
F-1;Toiture de la halle;Valbrune;Luc Morel;En cours;120 000,50;30 000,00;13/07/2026;18/12/2026;25 %
F-2;Ascenseur du musée;Valbrune;Luc Morel;Terminé;80 000,00;79 500,00;06/07/2026;18/09/2026;100 %
F-3;Pont piéton;Clairmont;Anne Vial;Planifié;210 000,00;;11/01/2027;25/06/2027;0 %
`);

// 18 and 19. No lists of projects: a store list, and projects that are formulas saved without their results.
text("18-store-list.csv", "Item,Qty,Shelf\nChairs,4,B2\nTables,2,B3\nLamps,9,C1\n");
{
  const ws = sheet([["Project ID", "Project Name", "Budget (USD)"], ["X-1", "x", 1], ["X-2", "x", 1]]);
  for (const r of [2, 3]) for (const c of "ABC") ws[c + r] = { t: "z", f: `Plan!${c}${r}` };
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "List");
  writeFileSync(join(here, "19-no-results.xlsx"), XLSX.write(wb, { type: "buffer", bookType: "xlsx", compression: true, sheetStubs: true }));
}

// 20. A builder's job list: jobs, jobsites, superintendents, notices to proceed. Paid to date is all it says about what the work has cost.
{
  const rows = [["Hillside Builders: active jobs"], [], ["Job #", "Job Name", "Jobsite", "Superintendent / PM", "Owner", "Contract Value", "Released to date", "Paid to Date", "NTP Date", "Substantial Completion", "% Done", "Status", "Change Orders", "Crew van", "Remarks"],
    ["B-01", "Tilt-wall warehouse", "Harbor Road", "Rosa Delgado", "Harbor Holdings LLC", 4017000, 2000000, 1200000, day("2026-06-15"), day("2027-03-12"), pct(0.4), "Under construction", 3, "Van 2", ""],
    ["B-02", "Dock repair", "Pier Street", "Tom Boone", "Port Authority", 1995000, 0, 0, day("2026-12-07"), day("2027-04-30"), 0, "Bidding", "", "Van 1", "waiting on the permit"],
    ["B-03", "Pipe rack", "Harbor Road", "Rosa Delgado", "Harbor Holdings LLC", 2729000, 2600000, 2500000, day("2026-03-02"), day("2026-12-18"), pct(0.85), "Under construction", 1, "Van 2", ""],
    ["B-04", "Clinic shell", "Mill Lane", "Linh Tran", "Mill Lane Clinic Trust", 889000, 300000, 45000, day("2026-09-14"), day("2027-02-26"), 0, "Under construction", "", "Van 3", ""],
    ["", "TOTAL", "", "", "", 9630000, 4900000, 3745000]];
  book("20-builder.xlsx", [["Jobs", sheet(rows)]]);
}

// 21. No dates, no payments, and the people under a heading that nobody else uses. The total is not round: nothing of it may turn up as "not recommended".
text("21-no-dates.csv", `Project,Location,Budget (USD),Released (USD),Actual cost (USD),% complete,Status,Boss,Agreed on
Bridge deck,Northbank,70201300,40000000,30000000,50,In progress,Ines Falk,yes
River wall,Northbank,41000600,20000000,15000000,40,In progress,Omar Reyes,yes
Pump house,Southgate,30900400,9000000,4000000,0,In progress,Ines Falk,yes
Ferry steps,Southgate,8000600,0,0,0,Planned,Omar Reyes,no
`);
console.log("tests/files: 21 lists written");

// 22 to 28 were written by a builder who tried the demo (29 December): they stand here as files. 29 to 31: a contractor in the United Kingdom,
// an IT rollout, a municipality. Each has the headings of its trade and lacks something (a cost, a released amount, a manager).
{
  const pick = (list, i) => list[i % list.length], iso = (y, m, d) => [y, m, d], uk = ([y, m, d]) => `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`, us = ([y, m, d]) => `${m}/${d}/${y}`;
  const add = ([y, m, d], months) => iso(y + Math.floor((m - 1 + months) / 12), ((m - 1 + months) % 12) + 1, Math.min(d, 28)), gone = (from, to) => { const t = (x) => Date.UTC(x[0], x[1] - 1, x[2]), now = Date.UTC(2026, 9, 15); return Math.min(1, Math.max(0, (now - t(from)) / (t(to) - t(from)))); };
  const jobs = ["Quayside flats block A", "Primary school hall", "Fire station refit", "Retail park units 4 to 6", "Library roof", "Care home extension", "Office fit-out level 3", "Leisure centre pool plant", "Village surgery", "Bus depot canopy", "College workshop", "Listed barn conversion", "Car park deck repair", "Community centre", "Science block windows", "Warehouse 9", "Nursery extension", "Town hall lift", "Student rooms phase 2", "Harbour office", "Clinic entrance", "Sports pavilion"];
  text("29-uk-contractor.csv", ["Contract Ref,Contract,Site,Client,Contracts Mgr,Contract Sum (£),Valuation to Date (£),Cost to Date (£),Start on Site,PC Date,% Compl.,Status", ...jobs.map((name, i) => {
    const from = iso(2026, 1 + (i * 5) % 11, 5 + i), to = add(from, 5 + (i * 3) % 9), share = gone(from, to), done = Math.min(100, Math.round(100 * share * (i % 4 === 1 ? 0.7 : 1.05))), sum = 180000 + ((i * 7919) % 47) * 95000, valued = Math.round(sum * done / 100 * 0.97), q = (n) => `"${n.toLocaleString("en")}"`;
    return [`C${4100 + i}`, name, pick(["Westhaven", "Marlow Green", "Eastcliff", "Thornby"], i), pick(["Harbour Homes Ltd", "Borough Council", "Alder Trust"], i), pick(["Ruth Ansell", "Greg Pike", "Owen Birch"], i), q(sum), q(valued), q(Math.round(valued * (i % 5 === 2 ? 1.12 : 0.93))), uk(from), uk(to), `${done}%`, done >= 100 ? "Completed" : done ? "On site" : "Awarded"].join(",");
  })].join("\n"));
  const rolls = ["Finance system", "Payroll move", "Laptop refresh", "Branch network", "Card payments", "Data warehouse", "Service desk tool", "Staff app", "Single sign-on", "Document archive", "Phone system", "Backup site", "Web shop", "Warehouse scanners", "Meeting rooms", "Mail migration", "CRM rollout", "Patch service", "Visitor Wi-Fi", "Time recording"];
  text("30-it-rollout.csv", ["Project,Product Owner,Team,Budget,Actuals,Start,Go-live,% done,RAG,Phase", ...rolls.map((name, i) => {
    const from = iso(2026, 3 + (i * 2) % 9, 1 + i), to = add(from, 4 + (i * 5) % 10), share = gone(from, to), done = Math.min(100, Math.round(100 * share * (i % 3 === 1 ? 0.6 : 1.02))), sum = 40000 + ((i * 31) % 23) * 21500;
    return [name, pick(["Ivy Chen", "Marc Dubois", "Sara Lind"], i), pick(["Infrastructure", "Applications", "Data"], i), `$${sum}`, `$${Math.round(sum * done / 100 * 1.04)}`, us(from), us(to), done, pick(["Green", "Amber", "Red", "Green"], i), done >= 100 ? "Live" : done ? "Build" : "Planning"].join(",");
  })].join("\n"));
  const works = ["Main Street drains", "Riverside footpath", "Market hall roof", "Water main renewal", "Street lights LED", "Cemetery wall", "Fire engine bay", "Playground safety", "Sewer lining", "Bridge bearings", "Town square paving", "Waste depot", "Library access", "Flood gate", "School crossing", "Bus shelters", "Landfill cap", "Pump station", "Tree planting", "Council chamber sound", "Cycle lane", "Clinic parking", "Swimming pool filters", "Tourist office"];
  text("31-municipality.csv", ["Town of Alder Creek capital works", "", "Vote No.,Description of Works,Ward,Department,Allocation,Expenditure,Balance,Status", ...works.map((name, i) => {
    const sum = 60000 + ((i * 53) % 29) * 34000, spent = i % 4 === 3 ? 0 : Math.round(sum * (0.2 + (i % 4) * 0.35));
    return [`V${String(200 + i)}`, name, `Ward ${1 + (i % 6)}`, pick(["Roads", "Water", "Parks", "Buildings"], i), sum, Math.min(spent, sum), sum - Math.min(spent, sum), pick(["In progress", "In progress", "Completed", "Not started"], i)].join(",");
  }), "", `Total,,,,${works.reduce((s, _, i) => s + 60000 + ((i * 53) % 29) * 34000, 0)},,,`].join("\n"));
  // no heading says "budget", though there are amounts: the window asks first which one it is
  text("32-no-budget.csv", ["Job,Yard,Lead,Fee Basis,Job Cost to Date,Start,Finish,% done", "North wing,Alder,Ivy Chen,250000,90000,2026-07-06,2026-12-18,40", "South wing,Alder,Ivy Chen,310000,20000,2026-09-01,2027-03-26,10", "Gate house,Birch,Marc Dubois,85000,85000,2026-06-01,2026-09-30,100", "Boiler room,Birch,Marc Dubois,140000,35000,2026-08-03,2027-01-29,20"].join("\n"));
}
