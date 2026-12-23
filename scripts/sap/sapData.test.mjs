import assert from "node:assert/strict"; import { sapDifferences, placeAll, totals, available } from "../../src/sapData.js";
const S = (sap_id, released, commitment, expenditure, x = {}) => ({ sap_id, released, commitment, expenditure, prior_released: 0, kept: {}, ...x });
const sap = [S("A", "100", "10", "20"), S("B", 124, 5, 36, { prior_released: 56 }), S("C", 50, 50, 0), S("D", 10, 5, 9), S("E", 7, 0, 7, { removed: true }), S("F", 30, 0, 30, { kept: { "project.released": { sap: 30 } } })];
const projects = [{ id: 1, code: " a ", amount_released: "100.00", actual_cost: 20.4 }, { id: 2, code: "B", amount_released: 68, actual_cost: 0 }, { id: 3, code: "C", amount_released: 40, actual_cost: 50 }, { id: 4, code: "-", amount_released: 9 }, { id: 5, code: "E", amount_released: 1, actual_cost: 1 }, { id: 6, code: "F", amount_released: 25, actual_cost: 30 }];
const past = [{ id: 9, code: "B", released_amount: 56 }, { id: 10, code: "D", released_amount: 8 }];
const d = sapDifferences({ projects, past, sap }), get = (k) => d.find((x) => x.key === k);
assert.equal(d.length, 5); assert.deepEqual(d.map((x) => x.key), ["C:project:spent", "B:project:spent", "C:project:released", "F:project:released", "D:past:released"]);
assert.equal(get("C:project:spent").note, "ordered"); assert.equal(get("B:project:spent").note, "cumulative"); assert.equal(get("C:project:released").value, 50); assert.ok(get("F:project:released").kept); assert.equal(get("D:past:released").diff, 2);
sap[5].released = 31; assert.equal(sapDifferences({ projects, past, sap }).find((x) => x.key === "F:project:released").kept, null);   // SAP moved again: it comes back
const all = placeAll({ projects, past, sap }); assert.equal(all.length, 5); assert.equal(all.find((x) => x.sap_id === "D").over, true); assert.equal(all.find((x) => x.sap_id === "C").over, false); assert.equal(available(sap[0]), 70);
assert.equal(totals(all).released, 100 + 124 + 50 + 10 + 31); console.log("sapData.test: ok");
