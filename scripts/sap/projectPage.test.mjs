// node scripts/sap/projectPage.test.mjs — the page of one project: its wording, its records, the shape of its picture.
import assert from "node:assert/strict";
import { pct, shape } from "../../src/allProjects/data.js";
import { day, hour, loadRecords, moves, neighbours, sapFields, signed, stock, talk } from "../../src/allProjects/records.js";
import { otherName } from "../../src/allProjects/view.js";
import { budgetParts, pourScene, shapePour, STRIDE } from "../../src/allProjects/pourScene.js";
let n = 0; const ok = async (name, f) => { await f(); n++; console.log("  ok", name); };
const S = (o) => ({ sap_id: "IT.261010-01", description: "ROOF WORKS", launch_year: "25-26", total_budget: "100", released: "100", commitment: "10", expenditure: "60", status: "Healthy", first_seen: "2026-12-23T07:20:00Z", seen_at: "2026-12-27T05:10:00Z", ...o });
const row = (o, more = {}) => shape({ sap: [S(o)], ...more })[0], sum = (a) => a.reduce((x, y) => x + y, 0), near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);

// ── words ──
await ok("shares never round something to nothing, nor nearly all to all", () => assert.deepEqual([null, 0, 0.3, 0.99, 1.4, 50, 99.6, 100, 130.2].map((v) => pct(v, 100)).concat(pct(5, 0)), [null, "0%", "under 1%", "under 1%", "1%", "50%", "99%", "100%", "130%", null]));
await ok("a change carries its sign", () => assert.deepEqual([1500000, -2500, 0].map(signed), ["+1,500,000", "−2,500", "0"]));
await ok("dates are Pakistan's", () => { assert.equal(day("2026-12-25T19:30:00Z"), "26 Dec 2026"); assert.equal(hour("2026-12-25T19:30:00Z"), "00:30"); assert.equal(day(null), ""); assert.equal(day("nonsense"), ""); });
await ok("SAP's description shows only when it says something else", () => { const p = (name) => ({ projects: [{ id: "p", code: "IT.261010-01", name }] }); assert.equal(otherName(row({}, p("Roof works"))), null); assert.equal(otherName(row({}, p("Roof & Drains"))), "ROOF WORKS"); assert.equal(otherName(row({})), null); });
await ok("every SAP field that holds something is there, with SAP's own word; an empty one is left out", () => {
  const { budget, about } = sapFields(row({ available_budget: "30", utilization_display: "70%", planned_qty: "12.5" })); assert.deepEqual([...budget, ...about].map((f) => f.sap), ["TOTAL BUDGET", "RELEASED", "EXPENDITURE", "COMMITMENT", "AVAILABLE", "UTILIZATION %", "PROJECT ID", "DESCRIPTION", "LAUNCH YEAR", "PLANNED QTY", "STATUS"]);
  const at = (sap) => [...budget, ...about].find((f) => f.sap === sap); assert.equal(at("AVAILABLE").v, "30"); assert.equal(at("AVAILABLE").note, null); assert.equal(at("LAUNCH YEAR").v, "FY 2025-26");
});
await ok("over-spent reads Over by, and SAP's own figure is named when it differs", () => { const f = sapFields(row({ expenditure: "120", available_budget: "0" })).budget[4]; assert.deepEqual([f.k, f.v, f.bad, f.note], ["Over by", "30", true, "SAP shows 0"]); });
await ok("no fiscal year stays unsaid, never invented", () => assert.equal(sapFields(row({ sap_id: "OLD-7", launch_year: null })).about.some((f) => f.sap === "LAUNCH YEAR"), false));

// ── what moved ──
const C = (at, field, old, now) => ({ at, field, old, new: now });
await ok("one entry per reading, newest first, the first reading last", () => { const l = moves([C("2026-12-26T09:05:00Z", "commitment", 50, 37), C("2026-12-26T09:05:00Z", "expenditure", 41, 54), C("2026-12-25T09:05:00Z", "released", 90, 135)], row({}));
  assert.deepEqual(l.map((e) => e.kind), ["moved", "moved", "first"]); assert.deepEqual(l[0].lines.map((x) => [x.word, x.by]), [["Ordered", -13], ["Spent", 13]]); assert.equal(l[2].at, "2026-12-23T07:20:00Z"); });
await ok("nothing moved: the last reading says so, but only on another day", () => { assert.deepEqual(moves([], row({})).map((e) => e.kind), ["same", "first"]); assert.deepEqual(moves([], row({ seen_at: "2026-12-23T09:00:00Z" })).map((e) => e.kind), ["first"]); });
await ok("a project that came later is new, one that left is gone; changes of nothing are skipped", () => { assert.deepEqual(moves([C("2026-12-26T09:05:00Z", "new", null, 40), C("2026-12-27T09:05:00Z", "gone", 40, null), C("2026-12-27T09:06:00Z", "status", 1, 2), C("2026-12-27T09:07:00Z", "released", 5, "5")], row({})).map((e) => [e.kind, e.released]), [["gone", 0], ["new", 40]]); });

// ── inventory and follow-ups ──
const L = (o) => ({ id: Math.random(), description: "Chairs", supplier_name: "Alpha", total: 10, currency: "PKR", delivery_status: "delivered", ...o });
await ok("inventory: other currencies are named, never added; lines SAP deleted are out", () => { const s = stock([L({ total: 60 }), L({ total: 30, delivery_status: "partly", supplier_name: "Beta" }), L({ total: 10, delivery_status: "not_delivered" }), L({ total: 5000, currency: "EUR" }), L({ total: 999, sap_deleted: true }), L({ total: 999, not_in_sheet_since: "2026-12-01" })]);
  assert.deepEqual([s.count, s.value, s.of.delivered.value, s.suppliers, s.topSupplier], [4, 100, 60, 2, "Alpha"]); assert.deepEqual(s.other, [{ currency: "EUR", total: 5000 }]); assert.deepEqual(s.top.map((l) => l.total), [60, 30, 10]); near(sum(Object.values(s.of).map((x) => x.value)), 100); assert.equal(stock([]), null); assert.equal(stock([L({ sap_deleted: true })]), null); });
const P = (kind, created_at, o = {}) => ({ kind, created_at, author_name: "A Manager", ...o });
await ok("follow-ups: the latest status, a later message, and a request that waits", () => { const posts = [P("message", "2026-10-01", { body: "Old" }), P("status_request", "2026-10-02"), P("status", "2026-10-03", { pct_complete: 60, justification: "Walls are up" }), P("message", "2026-10-04", { body: "Paint is next" })], t = talk({ status: "open", status_pct: 60, status_pending_since: "2026-12-01" }, posts);
  assert.deepEqual([t.pct, t.status.text, t.message.text, t.waiting, t.posts], [60, "Walls are up", "Paint is next", "2026-12-01", 3]); });
await ok("a message older than the status is not repeated; a closed project waits for nobody", () => { const t = talk({ status: "closed", status_pct: 100, status_pending_since: "2026-12-01" }, [P("message", "2026-10-01", { body: "Old" }), P("status", "2026-10-03", { pct_complete: 100, justification: "Handed over" })]); assert.equal(t.message, null); assert.equal(t.waiting, null); });
await ok("no posts readable: what the summary says still shows; nothing at all is no status", () => { assert.equal(talk({ status_pct: 40, status_justification: "Half way", status_at: "2026-10-03" }, []).status.text, "Half way"); const t = talk(null, []); assert.deepEqual([t.pct, t.status, t.message, t.waiting], [null, null, null, null]); });

// ── reading ──
await ok("refused reads leave their part out, nothing fails, nothing is written", async () => {
  const asked = [], r = row({}, { projects: [{ id: "p1", code: "IT.261010-01", name: "Roof" }], past: [{ id: "q1", code: "IT.261010-01", name: "Roof", fiscal_year: "FY 25-26", status: "open" }] });
  const supa = async (path, opts) => { asked.push([path, opts]); if (/inventory_items|epdd_pdds|project_payments/.test(path)) throw new Error("permission denied for table x"); if (/project_assignments/.test(path)) return [{ user_id: "u1" }, { user_id: "u2" }]; if (/user_profiles/.test(path)) return [{ id: "u1", full_name: "First Manager" }, { id: "u2", username: "second" }]; if (/project_attachments/.test(path)) return [{ kind: "document" }, { kind: "site_visit" }, { kind: "site_visit" }]; return []; };
  const d = await loadRecords(supa, "t", r); assert.deepEqual([d.stock, d.payments, d.pdds, d.past, d.tasks, d.docs, d.photos], [null, [], [], null, null, 1, 2]); assert.deepEqual(d.managers, ["First Manager", "second"]); assert.ok(asked.every(([, o]) => !o.method && !o.body)); assert.equal(new Set(asked.map(([p]) => p)).size, asked.length); assert.deepEqual(d.failed, {});
});
await ok("no answer is not the same as nothing there: each part says it apart", async () => {
  const failed = async (which) => (await loadRecords(async (p) => { if (which.test(p)) throw new Error("Failed to fetch"); return []; }, "t", row({}))).failed;
  assert.deepEqual([await failed(/sap_changes/), await failed(/inventory/), await failed(/./)], [{ changes: true }, { portal: true }, { changes: true, portal: true }]);
});
await ok("a project that is only in SAP asks for two things", async () => { const asked = []; await loadRecords(async (p) => { asked.push(p.match(/v1\/(\w+)/)[1]); return []; }, "t", row({})); assert.deepEqual(asked.sort(), ["inventory_items", "sap_changes"]); });
await ok("more than a thousand inventory lines are read to the end", async () => { let calls = 0; const d = await loadRecords(async (p) => { if (!/inventory_items/.test(p)) return []; calls++; const at = +p.match(/offset=(\d+)/)[1]; return Array.from({ length: Math.min(1000, 1234 - at) }, (_, i) => L({ id: at + i, total: 1 })); }, "t", row({})); assert.deepEqual([calls, d.stock.count, d.stock.value], [2, 1234, 1234]); });
await ok("neighbours follow the list as shown", () => { const l = ["A-1", "B-2", "C-3"].map((id) => ({ id })); assert.deepEqual([neighbours(l, "b-2").prev.id, neighbours(l, "b-2").next.id, neighbours(l, "A-1").prev, neighbours(l, "C-3").next, neighbours(l, "Z-9").at, neighbours(null, "A-1").of], ["A-1", "C-3", null, null, -1, 0]); });

// ── the picture ──
const colors = [[34, 196, 168], [242, 169, 59], [91, 168, 245], [60, 200, 245]];
const draw = (o, width = 1148, compact = false) => { const b = budgetParts(row(o)), s = pourScene({ width, compact, light: false, v: b.v, colors, over: [240, 90, 120] }); return { b, s, q: shapePour(s, b.v) }; };
await ok("what was released is what was spent, ordered and left", () => { const { b } = draw({}); assert.deepEqual([b.spent, b.ordered, b.left, b.over], [60, 10, 30, 0]); near(b.v.f0 + b.v.f1 + b.v.f2, 1); });
await ok("over-spent: nothing left, the third tank holds what is missing", () => { const { b } = draw({ expenditure: "120" }); assert.deepEqual([b.left, b.over, b.v.f2, b.v.over], [0, 30, 0, 1]); near(b.v.f0 + b.v.f1, 1); near(b.v.l0, 1); near(b.v.l2, 0.25); });
await ok("nothing released: the tube is dry", () => { const { b } = draw({ released: "0", expenditure: "0", commitment: "0" }); assert.deepEqual([b.v.flow, b.v.l0, b.v.l1, b.v.l2], [0, 0, 0, 0]); });
await ok("released before this year: never more than was released, no split when it is all of it", () => { const b = (prior_released) => budgetParts(row({ prior_released })); assert.deepEqual([b("40").prior, b("40").inYear, b("40").v.prior], [40, 60, 0.4]); assert.deepEqual([b("500").prior, b("500").inYear, b("500").v.prior], [100, 0, 1]); assert.equal(b(null).v.prior, 1); });
await ok("something small is still seen, nothing is not", () => { const { b } = draw({ released: "1000000", expenditure: "1000", commitment: "0" }); near(b.v.l0, 0.03); assert.equal(b.v.l1, 0); });
for (const [name, o] of [["everyday", {}], ["over", { expenditure: "120" }], ["dry", { released: "0", expenditure: "0", commitment: "0" }], ["all spent", { expenditure: "100", commitment: "0" }], ["untouched", { expenditure: "0", commitment: "0" }], ["prior", { prior_released: "40" }], ["a thread", { released: "1234567890", expenditure: "5", commitment: "1234567000" }]])
  await ok(`${name}: every point is a number and inside the picture, at every width`, () => { for (const [w, c] of [[280, true], [366, true], [700, true], [820, false], [1066, false], [1148, false], [1672, false], [2400, false]]) { const { s, q } = draw(o, w, c); for (const d of [q.main, q.floor, ...q.arms.filter(Boolean).map((a) => a.data)]) { assert.equal(d.length % STRIDE, 0); assert.ok(d.every(Number.isFinite), `${name} ${w}`); }
    assert.equal(s.tanks.length, 3); s.tanks.forEach((t, i) => { assert.ok(t.x - t.a - t.wall >= 0 && t.x + t.a + t.wall <= s.w, `tank ${i} at ${w}`); assert.ok(t.floor + t.base < s.h); if (i) assert.ok(t.x - t.a - t.wall > s.tanks[i - 1].x + s.tanks[i - 1].a + s.tanks[i - 1].wall, `tanks touch at ${w}`); }); assert.ok(Number.isFinite(q.len) && q.len > 0 && Number.isFinite(q.last)); } });
console.log(`${n} passed`);
