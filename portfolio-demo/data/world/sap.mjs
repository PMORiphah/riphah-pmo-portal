// The invented world: SAP's project report. 486 projects of ten years, three readings, what changed between them, and the report's
// own summary tables. For this year's projects the figures are the portal's, except where DIFF says so: those are the ones the PMO
// has to decide on in SAP Check. All amounts are multiples of 500.
import { NAMES, CENTRES } from "./sapnames.mjs";
import { CARRY } from "./carry.mjs";

const COUNT = { 18: 8, 19: 11, 20: 16, 21: 22, 22: 34, 23: 52, 24: 78, 25: 96, 26: 112, 27: 57 };
const READS = ["2026-10-08T05:10:00Z", "2026-10-14T05:05:00Z", "2026-10-15T05:10:00Z"];
/** Where SAP and the portal differ today: [released, spent] in SAP. */
export const DIFF = { A5: { released: 5500000 }, A9: { released: 2600000 }, I1: { released: 30000000 }, A11: { spent: 3270000 }, A13: { spent: 3540000 }, A6: { spent: 7862000, kept: "2026-10-14T06:10:00Z" } };
const PAST_DIFF = { "ET.252010-02": 9200000 };
const TAG = { Northbridge: ["Northbridge", "NB"], Hostels: ["Hostels", "Hostels"], Lakeside: ["Lakeside", "LKS"], Eastgate: ["Eastgate", "EGT"], Westfield: ["Westfield", "WF"], Hillview: ["Hillview", "HV"], "Riverside Hospital": ["Riverside", "RVH"], "Central Office": ["Central Office", "Central Office"] };
const SHORT = [[/\bair conditioning\b/i, "AC"], [/\breplacement\b/i, "Repl."], [/\bfurniture\b/i, "Furn."], [/\bequipment\b/i, "Equip."], [/\brenovation\b/i, "Renov."], [/\bgenerator\b/i, "Gen."], [/\binstallation\b/i, "Inst."], [/\blaboratory\b/i, "Lab"], [/\bwaterproofing\b/i, "Waterpr."], [/\bmachines\b/i, "Mach."], [/\bclassrooms?\b/i, "Class Rm."], [/\bupgrade\b/i, "Upgrd."]];
const AREA = [["Information Technology", /camera|wi-fi|server|network|software|laptop|computer|telephone|signage|cabling|backup|data centre|fibre|e-mail|desktop|licen|scann|kiosk|token|digital|records|printer|audit|firewall|access|gates?\b|portal|sign-in|tracking|monitoring tools|clients|switch|screens?\b|video|projector|sound|AV\b|recording/i],
  ["Laboratory and Medical Equipment", /microscop|lab\b|analys|monitor|theatre|dental|x-ray|ultrasound|ventilat|dialysis|oxygen|icu|incubat|anaesth|steril|autoclav|surg|manikin|simulat|ct |mammog|endoscop|defib|infusion|centrifug|instruments|pcr|spectro|cabinets, 4|oscillo|kiln|milling|cooling unit|blood|phantom|suction|physio|beds?\b|wheelchair|models|nurse call|heart|incinerator|clinic|kits?\b/i],
  ["Furniture and Books", /chair|desk|table|seat|shelv|locker|cupboard|furniture|furn\.|books?|journal|rack|bench|mattress|lounge|curtain|carpet|collection|stands?\b|counters/i],
  ["Power and Air Conditioning", /generator|gen\.|solar|ac\b|air condition|ups\b|transformer|switchboard|power|electric|rewiring|lights?\b|lighting|boiler|heater|heating|cooler|chiller|lift|pump|panel|ventilation|exhaust|fans?\b|air handling|extraction/i],
  ["Civil Works", /./]];
const areaOf = (d) => AREA.find(([, re]) => re.test(d))[0];
const PLANTS = { 11: "1100", 12: "1200", 21: "2100" };
const plantOf = (id) => (id.startsWith("EU") ? "2100" : /^ET\.\d{2}(20|30|40)/.test(id) ? "1100" : /^ET/.test(id) ? "1200" : "Not assigned");
void PLANTS;

export function buildSap({ uid, projects, past, benefits, inventory, seed = 20261015 }) {
  // what the purchase orders say: delivered = spent, still open = ordered (A3 and A7 have ordered more than was released)
  const orders = new Map(); for (const i of inventory) { const o = orders.get(i.sap_project_code) || orders.set(i.sap_project_code, { name: i.sap_project_name, own: !i.project_id && !i.past_project_id, spent: 0, ordered: 0 }).get(i.sap_project_code); o.ordered += i.open_value; o.spent += i.total - i.open_value; }
  let s = seed; const R = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const step = (v, k) => Math.round(v / k) * k, amount = (v) => step(v, v > 2e7 ? 100000 : v > 4e6 ? 50000 : v > 1e6 ? 10000 : 500), half = (v) => step(v, 500);
  const S = new Map(), org = (c) => (c.startsWith("1") ? "EU" : "ET");
  const terse = (d) => { let t = d; for (const [re, to] of SHORT) t = t.replace(re, to); return t; };
  const cut = (d) => d.slice(0, 40).trim();
  const word = (r, spent, ordered) => { if (r <= 0) return "Not released"; const u = (spent + ordered) / r; return u >= 1.0000001 ? "Over-committed" : u >= 0.9 ? "Near Exhaustion" : u < 0.15 ? "Underutilized" : "Healthy"; };
  const put = (sap_id, description, yy, o) => {
    if (S.has(sap_id)) throw new Error(`SAP ID twice: ${sap_id}`);
    const released = half(o.released), expenditure = half(o.spent), commitment = half(o.ordered || 0), left = released - expenditure - commitment, total_budget = half(o.budget ?? released);
    const years = o.years || [String(1999 + yy)], u = released > 0 ? (expenditure / released) * 100 : 0, qty = o.qty || null;
    for (const v of [released, expenditure, commitment, total_budget]) if (v % 500 || v < 0) throw new Error(`${sap_id}: ${v}`);
    S.set(sap_id, { sap_id, description: cut(description), launch_year: `${yy - 1}-${yy}`, budget_year: years.join(", "), total_budget, released, commitment, expenditure, available_budget: Math.max(0, left), planned_qty: qty ? String(qty[0]) : null, actual_qty: qty ? String(qty[1]) : null,
      utilization_display: released > 0 ? `${u.toFixed(1)}%` : null, status: word(released, expenditure, commitment), first_seen: READS[0], changed_at: READS[0], seen_at: READS[2], prior_released: 0, kept: o.kept || {}, removed: false });
  };

  /* this year's projects, as the portal knows them */
  for (const p of projects) { const k = p._key, d = DIFF[k] || {}, released = d.released ?? p.amount_released, spent = d.spent ?? p.actual_cost;
    put(p.code, k.length === 3 && Number(k.slice(1)) % 3 === 0 ? terse(p.name) : p.name, 27, { released, spent, ordered: orders.get(p.code)?.ordered || 0, budget: p.bac || p.df_recommended_amount, ...(d.kept ? { kept: { "project.spent": { sap: d.spent, at: d.kept } } } : {}) }); }
  /* open and closed past projects */
  for (const p of past) { const pct = { "EU.241040-03": 0.85, "EU.251010-03": 0.7, "ET.252010-02": 0.93, "EU.251020-04": 1, "ET.250010-02": 0.6, "ET.243010-05": 0.42, "EU.251060-02": 0.9 }[p.code];
    const yy = Number(p.code.slice(3, 5)), released = PAST_DIFF[p.code] ?? p.released_amount, o = orders.get(p.code), spent = p.status === "closed" ? released : o ? o.spent : half(released * (pct ?? 0.7));
    put(p.code, p.name, yy, { released, spent, ordered: o ? o.ordered : p.status === "closed" || !pct ? 0 : half((released - spent) * 0.6), budget: p.approved_amount > released ? p.approved_amount : released, years: yy < 26 ? [String(1999 + yy), String(2000 + yy)] : undefined }); }
  /* finished projects with a benefit, and projects with payments still to be made */
  for (const b of benefits) if (!S.has(b.project_code)) put(b.project_code, b.project_name, Number(b.project_code.slice(3, 5)), { released: b.budget, spent: half(b.budget * (0.965 + R() * 0.035)) });
  for (const [code, name, , , amt] of CARRY) if (!S.has(code)) { const yy = Number(code.slice(3, 5)), released = amount(amt * (1.7 + R() * 2.2)); put(code, name, yy, { released, spent: released - half(amt * (1 + R() * 0.04)), ordered: amt, years: yy < 26 && R() < 0.5 ? [String(1999 + yy), String(2000 + yy)] : undefined }); }

  /* finished projects that only the inventory still knows */
  for (const [code, o] of orders) if (o.own && !S.has(code)) put(code, o.name, Number(code.slice(3, 5)), { released: half(o.spent), spent: half(o.spent) });

  /* the other years, from sapnames.mjs */
  const pool = [...NAMES]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const numbers = {}; for (const id of S.keys()) { const m = /^(E[UT]\.\d{6})-(\d+)/.exec(id); if (m) numbers[m[1]] = Math.max(numbers[m[1]] || 0, Number(m[2])); }
  const years = Object.keys(COUNT).map(Number).sort((a, b) => a - b); let old = 0, over = 0;
  // years with a fixed name first ("~=21"), so that they keep their place
  const take = (yy) => { let i = pool.findIndex((n) => n.only === yy); if (i < 0) i = pool.findIndex((n) => !n.only && n.from <= yy); return pool.splice(i, 1)[0]; };
  for (const yy of years) {
    let have = [...S.values()].filter((x) => x.launch_year === `${yy - 1}-${yy}`).length, n = 0;
    for (; have < COUNT[yy]; have++) {
      const it = take(yy), site = CENTRES[it.centre].site, early = yy <= 21, shout = R() < 0.07, [full, tag] = TAG[site] || [];
      let d = R() < 0.22 ? terse(it.name) : it.name;
      if (site && !d.includes(full) && (early ? R() < 0.8 : R() < 0.3)) { const long = `${d}, ${full}`; d = long.length <= 40 && R() < 0.6 ? long : `${d} ${tag}`.length <= 40 ? `${d} ${tag}` : d; }
      if (shout) d = d.toUpperCase();
      const pre = `${org(it.centre)}.${yy}${it.centre}`, id = early ? (yy <= 19 && n % 4 === 3 ? `CPX-${yy}${String(++n).padStart(2, "0")}` : `${org(it.centre)}.${yy}-${String(++n).padStart(3, "0")}`) : `${pre}-${String((numbers[pre] = (numbers[pre] || 0) + 1)).padStart(2, "0")}`;
      const age = 27 - yy, budget = amount(it.budget * (0.62 + 0.38 * ((yy - 18) / 9)) * (0.9 + R() * 0.22)), x = R();
      let released = budget, use, ordered = 0;
      if (age === 0) { released = n % 2 ? 0 : amount(budget * 0.4); use = 0; ordered = released ? half(released * 0.7) : 0; }
      else if (age === 1) { released = x < 0.72 ? budget : amount(budget * (0.4 + R() * 0.5)); use = R() < 0.3 ? 0.94 + R() * 0.06 : 0.28 + R() * 0.6; ordered = half(released * Math.min(1 - use, R() * 0.3)); }
      else if (age === 2) { released = x < 0.85 ? budget : amount(budget * (0.6 + R() * 0.35)); use = R() < 0.45 ? 0.95 + R() * 0.05 : 0.64 + R() * 0.25; ordered = R() < 0.35 ? half(released * Math.min(1 - use, R() * 0.12)) : 0; }
      else { released = x < 0.03 ? 0 : x < 0.9 ? budget : amount(budget * (0.7 + R() * 0.28)); use = R() < 0.3 ? 1 : R() < 0.35 ? 0.93 + R() * 0.07 : 0.79 + R() * 0.105; }
      if (!early && age > 0 && over < 6 && R() < 0.022 && released) { over++; use = 1.01 + R() * 0.05; ordered = 0; }
      if (early) old++;
      put(id, d, yy, { released, spent: half(released * use), ordered, budget: over && use > 1 ? amount(budget * 1.12) : budget, years: age > 0 && R() < 0.24 ? [String(1999 + yy), String(2000 + yy)] : undefined, qty: R() < 0.08 ? ((q) => [q, age === 1 ? Math.round(q * R()) : q])(2 + Math.floor(R() * 58)) : null });
    }
  }
  if (S.size !== 486) throw new Error(`SAP: ${S.size} projects`);

  /* what changed: the reading of 14 October against 8 October, and today's against 14 October */
  const sync = READS.map(() => uid("5a900001")), changes = [], code = (k) => projects.find((p) => p._key === k).code;
  const back = (sap_id, at, field, delta) => { const row = S.get(sap_id); changes.push({ sap_id, at, field, delta, row }); };
  const T = READS[2], M = READS[1];
  // today, on projects everybody knows
  for (const [k, field, delta] of [["A9", "released", 600000], ["A5", "released", 1000000], ["A11", "expenditure", 235000], ["A13", "expenditure", 180000], ["A5", "commitment", 640000], ["A9", "commitment", 420000], ["A8", "commitment", 90000], ["I1", "commitment", 1960000]]) back(code(k), T, field, delta);
  for (const [k, field, delta] of [["A1", "expenditure", 7294000], ["A1", "commitment", -7294000], ["A2", "expenditure", 1470000], ["A2", "commitment", -1470000], ["A4", "expenditure", 1300000], ["A8", "expenditure", 990000], ["A9", "expenditure", 1280000], ["A10", "released", 500000], ["A10", "expenditure", 460000], ["A6", "expenditure", 75000], ["I1", "released", 3000000]]) back(code(k), M, field, delta);
  back("ET.252010-02", M, "released", 460000); back("EU.251010-03", T, "expenditure", 385000); back("ET.250010-02", M, "expenditure", 520000); back("EU.241040-03", T, "commitment", -95000);
  // and on others that are still running
  const live = [...S.values()].filter((x) => !projects.some((p) => p.code === x.sap_id) && !changes.some((c) => c.sap_id === x.sap_id) && /^2[4-5]-/.test(x.launch_year) && x.released > 9e5 && x.expenditure > 4e5 && x.expenditure <= x.released).sort((a, b) => (a.sap_id < b.sap_id ? -1 : 1));
  for (let i = 0; i < 38; i++) { const x = live[(i * 11 + 3) % live.length], at = i % 3 === 1 ? M : T; if (changes.some((c) => c.sap_id === x.sap_id && c.at === at)) continue;
    const paid = half(Math.min(x.expenditure * 0.6, x.released * (0.03 + R() * 0.14))); if (!paid) continue;
    back(x.sap_id, at, "expenditure", paid); if (i % 4 === 0) back(x.sap_id, at, "commitment", -half(paid * 0.8)); }
  const fresh = [...S.values()].filter((x) => x.launch_year === "26-27" && !projects.some((p) => p.code === x.sap_id)).slice(-2);
  const rows = [], order = { released: 0, new: 1, expenditure: 2, commitment: 3 };
  for (const at of [T, M]) { const list = changes.filter((c) => c.at === at).map((c) => { const later = rows.filter((r) => r.sap_id === c.sap_id && r.field === c.field && r.at > at), now = later.length ? later[0].old : c.row[c.field]; return { sync_id: sync[at === T ? 2 : 1], sap_id: c.sap_id, at, field: c.field, old: now - c.delta, new: now, _p: projects.some((p) => p.code === c.sap_id) ? 0 : 1 }; });
    if (at === T) for (const x of fresh) { list.push({ sync_id: sync[2], sap_id: x.sap_id, at, field: "new", old: null, new: x.released, _p: 0 }); x.first_seen = T; }
    for (const c of list) { if (c.old != null && (c.old < 0 || c.old % 500)) throw new Error(`SAP change ${c.sap_id} ${c.field}: ${c.old}`); const row = S.get(c.sap_id); if (c.at > row.changed_at) row.changed_at = c.at; }
    rows.push(...list.sort((a, b) => a._p - b._p || order[a.field] - order[b.field] || Math.abs(b.new - (b.old || 0)) - Math.abs(a.new - (a.old || 0)))); }
  const sap_changes = rows.map(({ _p, ...c }, i) => ({ id: rows.length - i, ...c }));
  const changed = (at) => new Set(sap_changes.filter((c) => c.at === at && c.field !== "new").map((c) => c.sap_id)).size;
  const sap_syncs = READS.map((at, i) => ({ id: sync[i], captured_at: at, received_at: at, report_date: at.slice(0, 10), report_mode: "cached", projects: i === 2 ? 486 : 484, changed: i ? changed(at) : 0, added: i === 0 ? 484 : i === 2 ? 2 : 0, last_same_at: null }));

  /* the report's own summary tables */
  const all = [...S.values()].sort((a, b) => (a.sap_id < b.sap_id ? -1 : 1)), F = ["total_budget", "released", "commitment", "expenditure", "available_budget"], H = ["TOTAL BUDGET", "RELEASED", "COMMITMENT", "EXPENDITURE", "AVAILABLE"];
  const share = (a, b) => (b > 0 ? `${((a / b) * 100).toFixed(1)}%` : "0.0%"), fy = (x) => `20${x.launch_year}`, area = (x) => areaOf(x.description), plant = (x) => plantOf(x.sap_id);
  const table = (view, n, heads, keys, cols, sort) => { const g = new Map(); for (const x of all) { const k = keys.map((f) => f(x)).join("|"); (g.get(k) || g.set(k, []).get(k)).push(x); }
    const line = (k, xs) => { const sum = F.map((f) => xs.reduce((a, x) => a + x[f], 0)), v = { PROJECTS: String(xs.length), "RELEASED %": share(sum[1], sum[0]), "UTILIZATION %": share(sum[3], sum[1]) }; H.forEach((h, i) => { v[h] = String(sum[i]); }); return { sum, row: [...k.split("|"), ...cols.map((c) => v[c])] }; };
    const L = [...g].map(([k, xs]) => line(k, xs)); L.sort(sort || ((a, b) => (a.row.join() < b.row.join() ? -1 : 1))); return { view, n, columns: [...heads, ...cols], rows: L.map((x) => x.row) }; };
  const big = (a, b) => b.sum[1] - a.sum[1], money = ["PROJECTS", ...H, "UTILIZATION %"];
  const sap_breakdowns = [table("category", 0, ["FUNCTIONAL AREA"], [area], money, big), table("plant", 0, ["PLANT"], [plant], money, big), table("year", 0, ["YEAR"], [fy], ["PROJECTS", "TOTAL BUDGET", "RELEASED", "RELEASED %", "COMMITMENT", "EXPENDITURE", "AVAILABLE"]),
    table("pivots", 0, ["FUNCTIONAL AREA", "FISCAL YEAR"], [area, fy], ["PROJECTS", "RELEASED", "EXPENDITURE", "UTILIZATION %"]), table("pivots", 1, ["PLANT", "FISCAL YEAR"], [plant, fy], ["PROJECTS", "RELEASED", "EXPENDITURE", "UTILIZATION %"])];
  void old; return { sap_projects: all, sap_syncs, sap_changes, sap_breakdowns };
}
