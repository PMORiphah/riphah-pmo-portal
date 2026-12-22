// The living views' figures, worked out from the rows the dashboard already holds (nothing is fetched here).
// Money is in PKR million. P rows: [n, stage letter, budgeted 1|0, DF, approved, released, paid, name, id].
const M = (v) => (Number(v) || 0) / 1e6;
const LETTER = { pdd_not_submitted: "N", identified: "I", df_review: "D", ed_review: "E", mt_review: "M", approved: "A", closed: "C" };
export const isApprovedRow = (p) => p[1] === "A" || p[1] === "C";

export function livingData({ d, projects, su, suProposals, carry }) {
  const P = [...projects]
    .sort((a, b) => (+b.df_recommended_amount || 0) - (+a.df_recommended_amount || 0) || String(a.id).localeCompare(String(b.id)))
    .map((p, i) => [i + 1, LETTER[p.workflow_stage] || "N", p.project_type === "Budgeted" ? 1 : 0,
      M(p.df_recommended_amount), M(p.bac), M(p.amount_released), M(p.payments_made), p.name || `Project ${i + 1}`, p.id]);
  const sum = (rows, k) => rows.reduce((s, r) => s + r[k], 0);
  const ap = P.filter(isApprovedRow), wait = P.filter((p) => !isApprovedRow(p));
  const bud = ap.filter((p) => p[2]), non = ap.filter((p) => !p[2]);
  const df = M(d.df_recommended_total), approved = sum(ap, 4), released = M(d.budget_consumed), paid = M(d.payments_made_total);
  const relAp = sum(ap, 5), early = wait.filter((p) => p[5] > 0);
  return {
    su, suProposals, df, projects: d.total_projects || P.length,
    approved, approvedN: ap.length, budgeted: sum(bud, 4), budgetedN: bud.length, nonBudgeted: sum(non, 4), nonBudgetedN: non.length,
    released, releasedN: P.filter((p) => p[5] > 0).length, releasedOnApproved: relAp, releasedEarly: sum(early, 5), releasedEarlyN: early.length,
    paid, unpaid: Math.max(0, released - paid), unpaidN: P.filter((p) => p[5] - p[6] > 1e-6).length,
    remaining: Math.max(0, df - approved), remainingN: wait.filter((p) => p[3] > 0).length,
    approvedNotReleased: Math.max(0, approved - relAp), suCut: Math.max(0, su - df),
    carry: M(carry.total), carryN: carry.count, pcd: d.closed_count || 0, P,
  };
}
