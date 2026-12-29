// The invented world: what has been paid. One list per project, each line with its gross, the tax withheld and the net
// that left the bank. A project's payments made are the sum of the net amounts; SAP books the gross amounts as spent.
// Every amount is a multiple of 500 so that it still looks tidy after a change of currency.
// [paid on, payee, particulars, gross, tax withheld]
export const PAYMENTS = {
  A1: [
    ["2026-09-14", "MedSim Partners", "30% advance on the patient simulators and trainers, letter of award of 11 Sep", 9354000, 514500],
    ["2026-10-06", "Harbour Furniture Co.", "Ward beds with mattresses, delivered 28 Sep, 50% on delivery", 2100000, 115500],
    ["2026-10-08", "Harbour Furniture Co.", "Skills lab furniture and storage, delivered 5 Oct, 50% on delivery", 2235000, 123000],
    ["2026-10-13", "Summit Electrical Works", "Medical gas and electrical works, first running bill (40%)", 2240000, 168000],
    ["2026-10-13", "Brightline AV", "20% advance on the debriefing and recording system", 1390000, 76500],
  ],
  A2: [
    ["2026-09-17", "Oakridge Interiors", "12 study pods, delivered 15 Sep, 50% on delivery", 6900000, 379500],
    ["2026-09-22", "Clearview AV Solutions", "6 collaboration screens, 50% on delivery", 1920000, 105500],
    ["2026-10-07", "Oakridge Interiors", "Furniture and acoustic panels, 50% on delivery", 2255000, 124000],
    ["2026-10-12", "Summit Electrical Works", "Electrical and data works, first running bill (30%)", 1470000, 110500],
  ],
  A3: [
    ["2026-09-08", "Silverline Networks", "2 core switches, delivered 30 Aug, full payment on acceptance", 11200000, 616000],
    ["2026-09-23", "Silverline Networks", "10 distribution switches, 60% on delivery", 3840000, 211000],
  ],
  A4: [
    ["2026-09-02", "Crescent Medical Supplies", "20% advance on 12 bedside monitors", 3480000, 191500],
    ["2026-09-16", "Crescent Medical Supplies", "20% advance on the central monitoring station", 770000, 42500],
    ["2026-10-08", "Bluegate Technologies", "Network integration, design and survey stage (50%)", 1300000, 97500],
  ],
  A5: [
    ["2026-09-10", "Greenfield Solar Systems", "30% advance on 300 solar panels", 3780000, 208000],
    ["2026-10-02", "Apex Engineering Services", "Mounting structure, first bill (30%)", 699000, 52500],
  ],
  A6: [
    ["2026-08-18", "Northwind Builders", "Plumbing and drainage, first running bill", 1060000, 79500],
    ["2026-09-15", "Oakridge Interiors", "Sanitary fittings, delivered 12 Sep, full payment", 3170000, 174500],
    ["2026-09-28", "Northwind Builders", "Plumbing and drainage, second running bill", 1325000, 99500],
    ["2026-10-05", "Northwind Builders", "Floor and wall tiling, first running bill (90%)", 2232000, 167500],
  ],
  A7: [
    ["2026-09-29", "Harbour Furniture Co.", "240 examination chairs and 4 podiums, delivered 25 Sep", 1900000, 104500],
    ["2026-10-01", "Harbour Furniture Co.", "180 of 240 examination desks, first batch", 3150000, 173500],
  ],
  A8: [
    ["2026-09-03", "Crescent Medical Supplies", "30% advance on 8 dental chair units", 3480000, 191500],
    ["2026-09-24", "Crescent Medical Supplies", "16 operator stools, delivered 20 Sep", 288000, 16000],
    ["2026-10-06", "Apex Engineering Services", "Compressor and suction plant, 60% on order", 990000, 54500],
  ],
  A9: [
    ["2026-09-17", "Oakridge Interiors", "30% advance on counters and workstations", 705000, 39000],
    ["2026-10-12", "Harbour Furniture Co.", "40 waiting area seats, delivered 7 Oct", 1280000, 70500],
  ],
  A11: [
    ["2026-09-02", "Pinnacle Safety Systems", "Cameras and recorder, first lot", 2145000, 118000],
    ["2026-09-25", "Pinnacle Safety Systems", "Camera masts and foundations", 890000, 67000],
  ],
  A13: [
    ["2026-08-28", "Crescent Medical Supplies", "Surgical lights for theatres 1 and 2, installed, less retention", 1680000, 92500],
    ["2026-09-21", "Crescent Medical Supplies", "Surgical lights for theatres 3 and 4, installed, less retention", 1680000, 92500],
  ],
  C2: [
    ["2026-09-22", "Bluegate Technologies", "2 reception kiosks, final bill after handover", 1180000, 65000],
  ],
  C1: [
    ["2026-08-19", "Harbour Furniture Co.", "Lounge and meeting furniture with assembly, full payment on delivery", 2548000, 140000],
    ["2026-09-08", "Kestrel Office Supplies", "Kitchenette and staff lockers, full payment on delivery", 602000, 33000],
  ],
  I1: [
    ["2026-07-24", "Apex Engineering Services", "Basement fit-out, first running bill", 9500000, 712500],
    ["2026-08-28", "Apex Engineering Services", "Basement fit-out, second running bill", 8250000, 619000],
    ["2026-10-01", "Apex Engineering Services", "Basement fit-out, third running bill", 8900000, 667500],
  ],
  I2: [
    ["2026-08-20", "Summit Electrical Works", "Rewiring of four rental units", 2250000, 169000],
    ["2026-09-15", "Oakridge Interiors", "Doors and locks, four rental units", 400000, 22000],
  ],
};
// Booked in SAP but not paid yet: the invoice is in, the transfer is still to come.
export const BOOKED = { A10: 460000 };

const sum = (l, i) => (l || []).reduce((a, x) => a + x[i], 0);
export const gross = (k) => sum(PAYMENTS[k], 3);
export const paidNet = (k) => sum(PAYMENTS[k], 3) - sum(PAYMENTS[k], 4);
/** Actual cost in the portal = what SAP has booked as spent. */
export const booked = (k) => BOOKED[k] ?? gross(k);

/** project_payments: itemised, net = gross - tax. */
export function paymentRows({ uid, byKey, PMO, deptOf }) {
  let row = 118;
  return Object.entries(PAYMENTS).flatMap(([k, list]) => list.map(([paid_on, payee, particulars, g, tax]) => { const p = byKey(k); return {
    id: uid("9a7e0001"), project_id: p.id, paid_on, dept: deptOf(p), payee, particulars, gross: g, tax, net: g - tax,
    source: `FY 2026-27 payment record, row ${row += 3}`, created_by: PMO.id, created_at: `${paid_on}T09:20:00Z`, updated_at: `${paid_on}T09:20:00Z` }; }));
}
