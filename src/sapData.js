// SAP against the portal (pure: tested by scripts/sap/sapData.test.mjs).
// SAP's released and spent are cumulative over the years. For a project that started before FY 2026-27, prior_released is what
// earlier years released: the FY 26-27 row is compared with the rest, the past project with that earlier part.
const n = (v) => Number(v) || 0;
const id = (c) => String(c || "").trim().toUpperCase();
export const available = (s) => n(s.released) - n(s.commitment) - n(s.expenditure);
export const releasedThisYear = (s) => n(s.released) - n(s.prior_released);
/** Two figures are the same when they differ by less than a rupee (SAP shows whole rupees). */
export const same = (a, b) => Math.abs(n(a) - n(b)) < 1;

/** One row per figure that differs: { key, sap, kind, record, field, column, portal, value, diff, kept, note }. */
export function sapDifferences({ projects, past, sap }) {
  const by = new Map(sap.filter((s) => !s.removed).map((s) => [id(s.sap_id), s]));
  const out = [];
  const push = (s, kind, record, field, column, portal, value, note) => {
    if (same(portal, value)) return;
    const k = s.kept?.[`${kind}.${field}`];
    out.push({ key: `${s.sap_id}:${kind}:${field}`, sap: s, kind, record, field, column, portal: n(portal), value, diff: value - n(portal), note, kept: !!k && same(k.sap, value) ? k : null });
  };
  for (const p of projects) {
    const s = by.get(id(p.code)); if (!s) continue;
    push(s, "project", p, "released", "amount_released", p.amount_released, releasedThisYear(s), n(s.prior_released) > 0 ? "earlier" : null);
    push(s, "project", p, "spent", "actual_cost", p.actual_cost, n(s.expenditure), n(s.prior_released) > 0 ? "cumulative" : n(p.actual_cost) > 0 && n(s.commitment) > 0 && same(p.actual_cost, n(s.expenditure) + n(s.commitment)) ? "ordered" : null);
  }
  const current = new Set(projects.map((p) => id(p.code)));
  for (const p of past) {
    const s = by.get(id(p.code)); if (!s) continue;
    // Carried into FY 26-27: Past Projects may hold only the earlier years' release or the project's whole release; both are right.
    if (current.has(id(p.code)) && same(p.released_amount, s.released)) continue;
    push(s, "past", p, "released", "released_amount", p.released_amount, current.has(id(p.code)) ? n(s.prior_released) : n(s.released), null);
  }
  return out.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
}

/** Where each SAP project sits in the portal, and the totals of a set of SAP rows. */
export function placeAll({ projects, past, sap }) {
  const P = new Map(projects.filter((p) => id(p.code).length > 2).map((p) => [id(p.code), p])), Q = new Map(past.map((p) => [id(p.code), p]));
  return sap.filter((s) => !s.removed).map((s) => ({ ...s, project: P.get(id(s.sap_id)) || null, past: Q.get(id(s.sap_id)) || null, available: available(s), over: available(s) < -0.5 }));
}
export const totals = (rows) => rows.reduce((t, s) => ({ released: t.released + n(s.released), spent: t.spent + n(s.expenditure), ordered: t.ordered + n(s.commitment), left: t.left + available(s) }), { released: 0, spent: 0, ordered: 0, left: 0 });
