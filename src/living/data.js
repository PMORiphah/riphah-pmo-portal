// The living views' figures, worked out from the rows the dashboard already holds (nothing is fetched here).
// Money is in PKR million. P rows: [n, stage letter, budgeted 1|0, DF, approved, released, paid, name, id].
const M = (v) => (Number(v) || 0) / 1e6;
const LETTER = { pdd_not_submitted: "N", identified: "I", df_review: "D", ed_review: "E", mt_review: "M", approved: "A", closed: "C" };
export const isApprovedRow = (p) => p[1] === "A" || p[1] === "C";

// typed: figures the PMO typed over the live ones (null = live); they are drawn and shown as typed, as in the Original.
export function livingData({ d, projects, su, suProposals, carry, typed = {} }) {
  const P = [...projects]
    .sort((a, b) => (+b.df_recommended_amount || 0) - (+a.df_recommended_amount || 0) || String(a.id).localeCompare(String(b.id)))
    .map((p, i) => [i + 1, LETTER[p.workflow_stage] || "N", p.project_type === "Budgeted" ? 1 : 0,
      M(p.df_recommended_amount), M(p.bac), M(p.amount_released), M(p.payments_made), p.name || `Project ${i + 1}`, p.id]);
  const sum = (rows, k) => rows.reduce((s, r) => s + r[k], 0);
  const ap = P.filter(isApprovedRow), wait = P.filter((p) => !isApprovedRow(p));
  const bud = ap.filter((p) => p[2]), non = ap.filter((p) => !p[2]);
  const dfLive = M(d.df_recommended_total), apLive = sum(ap, 4), remainingLive = Math.max(0, dfLive - apLive);
  const df = typed.df ?? dfLive, approved = typed.approved ?? apLive, released = M(d.budget_consumed), paid = M(d.payments_made_total);
  const relAp = sum(ap, 5), early = wait.filter((p) => p[5] > 0);
  return {
    su, suProposals, df, dfN: P.filter((p) => p[3] > 0).length, projects: d.total_projects || P.length,
    approved, approvedN: ap.length, budgeted: typed.budgeted ?? sum(bud, 4), budgetedN: bud.length, nonBudgeted: typed.nonBudgeted ?? sum(non, 4), nonBudgetedN: non.length,
    released, releasedN: P.filter((p) => p[5] > 0).length, releasedOnApproved: relAp, releasedEarly: sum(early, 5), releasedEarlyN: early.length,
    paid, unpaid: P.reduce((s, p) => s + Math.max(0, p[5] - p[6]), 0), unpaidN: P.filter((p) => p[5] - p[6] > 1e-6).length,   // project by project, as its list
    remaining: typed.remaining ?? remainingLive, remainingLive, remainingN: wait.filter((p) => p[3] > 0).length,
    approvedNotReleased: Math.max(0, approved - relAp), suCut: Math.max(0, su - df),
    carry: typed.carry ?? M(carry.total), carryN: carry.count, pcd: typed.pcd ?? (d.closed_count || 0), P,
  };
}
