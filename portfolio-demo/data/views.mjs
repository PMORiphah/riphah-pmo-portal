// Portfolio demo: the database views, worked out from the tables (replicas of the portal's SQL views).
// Used by the generator (gen.mjs) to build the seed and by the demo backend in the page to work them
// out again after every change, so a figure edited on one page is the same on every other page.
// Plain JavaScript, no Node or browser APIs.
export const SPI_T = 0.95, CPI_T = 0.95;        // settings.spi_threshold / cpi_threshold as the sample has them
/** The limits as they stand in Settings; the pages read them here too (__dmLim), so a limit that is changed there counts everywhere. */
const LIMIT = globalThis.__DM_LIMITS = { spi: SPI_T, cpi: CPI_T, verdict: "" };
const readLimits = (settings) => { const of = (k) => settings?.find((x) => x.key === k)?.value, ok = (v, d) => { const x = Number(v); return x > 0 && x <= 1 ? x : d; };
  LIMIT.spi = ok(of("spi_threshold"), SPI_T); LIMIT.cpi = ok(of("cpi_threshold"), CPI_T); LIMIT.verdict = of("health_override") || ""; };
export const day = (s) => Math.round(new Date(String(s).slice(0, 10) + "T00:00:00Z").getTime() / 864e5);
const r = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
const num = (v) => Number(v) || 0;

/** A project without released budget, dates or an approved amount (a visitor's own list often has none): is it where its dates say it should be? */
function bySchedule(p, today, start, elapsed, pct) {
  if (p.workflow_stage === "closed") return "on_time";
  if (!(pct > 0) && !(start && day(start) < day(today))) return "not_started";
  if (pct < 100 && p.end_date && day(p.end_date) < day(today)) return "delayed";
  if (elapsed == null) return pct > 0 ? "on_time" : "delayed";
  return pct / 100 >= elapsed * LIMIT.spi ? "on_time" : "delayed";
}

export function metrics(p, today) {             // project_metrics
  const eff = p.actual_start_date || p.start_date;
  let el = null;
  if (eff && p.end_date && day(p.end_date) > day(eff)) {
    el = day(today) <= day(eff) ? 0 : day(today) >= day(p.end_date) ? 1 : (day(today) - day(eff)) / (day(p.end_date) - day(eff));
  }
  const bac = num(p.bac), ac = num(p.actual_cost), pct = num(p.pct_complete), rel = num(p.amount_released);
  const ev = bac * pct / 100;
  const appr = ["approved", "closed"].includes(p.workflow_stage);
  const schedule_flag = p.manual_schedule_flag ?? (!appr && !(pct > 0) ? "not_started" : !appr || rel == 0 || el == null || (bac == 0 && pct > 0) ? bySchedule(p, today, eff, el, pct) : ev >= bac * el * LIMIT.spi ? "on_time" : "delayed");
  const budget_flag = p.manual_budget_flag ?? (!appr || ac == 0 || pct == 0 || bac == 0 ? "not_started" : ev >= ac * LIMIT.cpi ? "within" : "over");
  return { ...p, effective_start: eff, earned_value: r(ev, 2), time_elapsed_fraction: r(el ?? 0, 4), planned_value: r(bac * (el ?? 0), 2),
    cpi: ac > 0 && bac > 0 ? r(ev / ac, 3) : null, spi: bac * (el ?? 0) > 0 ? r(ev / (bac * el), 3) : null,
    eac: ac > 0 && ev > 0 ? r(bac / (ev / ac), 2) : null,
    cost_variance: ac > 0 && bac > 0 ? r(ev - ac, 2) : null, schedule_variance: (el == null || bac == 0) && pct > 0 ? null : r(ev - bac * (el ?? 0), 2),
    schedule_flag, budget_flag };
}

export function dashboard(rows, today) {        // portfolio_metrics + portfolio_dashboard
  const m = rows.filter(p => p.portfolio === "capex").map(p => metrics(p, today));
  const S = (f, w = () => true) => m.filter(w).reduce((s, p) => s + Number(f(p) || 0), 0);
  const C = (w) => m.filter(w).length;
  const ncf = (p) => !p.is_carry_forward;
  // The same projects and the same cost as the Performance page (src/live/performance.js): approved and under way; what a project
  // has cost, or the budget released where no cost is recorded. Each index compares only projects that have both sides.
  const run = (p) => p.workflow_stage === "approved" && p.pct_complete > 0, cost = (p) => (Number(p.bac) > 0 ? Number(p.actual_cost) || Number(p.amount_released) || 0 : 0);   // without a budget there is nothing to judge a cost by
  const ev = S(p => p.earned_value, run), pv = S(p => p.planned_value, run), ac = S(cost, run);
  const cpi = ac > 0 ? r(S(p => p.earned_value, p => run(p) && cost(p) > 0) / ac, 3) : null, spi = pv > 0 ? r(S(p => p.earned_value, p => run(p) && p.planned_value > 0) / pv, 3) : null;
  return {
    total_projects: m.length, pdd_not_submitted_count: C(p => p.workflow_stage === "pdd_not_submitted" && ncf(p)),
    identified_count: C(p => p.workflow_stage === "identified" && ncf(p)), pdds_submitted: C(p => p.workflow_stage === "identified" && ncf(p)),
    in_df: C(p => p.workflow_stage === "df_review" && ncf(p)), in_ed: C(p => p.workflow_stage === "ed_review" && ncf(p)), in_mt: C(p => p.workflow_stage === "mt_review" && ncf(p)),
    approved_count: C(p => p.workflow_stage === "approved" && ncf(p)), closed_count: C(p => p.workflow_stage === "closed"),
    on_time_count: C(p => p.schedule_flag === "on_time" && p.workflow_stage === "approved"), delayed_count: C(p => p.schedule_flag === "delayed" && p.workflow_stage === "approved"),
    over_budget_count: C(p => p.budget_flag === "over" && p.workflow_stage === "approved"), scope_change_count: C(p => p.scope_change),
    carry_forward_count: C(p => p.is_carry_forward), carry_forward_amount: S(p => p.bac, p => p.is_carry_forward),
    payments_pending_count: C(p => p.payments_pending), payments_pending_amount: S(p => p.bac, p => p.payments_pending),
    su_requested_total: S(p => p.su_requested_amount, ncf), df_recommended_total: S(p => p.df_recommended_amount, ncf), approved_total: S(p => p.bac, ncf),
    budget_reduction: S(p => p.su_requested_amount, ncf) - S(p => p.df_recommended_amount, ncf),
    total_capex: S(p => p.df_recommended_amount), budget_consumed: S(p => p.amount_released), budget_remaining: S(p => p.df_recommended_amount) - S(p => p.amount_released),
    payments_made_total: S(p => p.payments_made),
    total_ev: r(ev, 2), total_pv: r(pv, 2), total_ac: ac, portfolio_cpi: cpi, portfolio_spi: spi,
    portfolio_health: cpi == null || spi == null ? "Insufficient Data" : LIMIT.verdict ? LIMIT.verdict : cpi >= LIMIT.cpi && spi >= LIMIT.spi ? "Good" : cpi < LIMIT.cpi - 0.05 && spi < LIMIT.spi - 0.05 ? "Critical" : "At Risk",
    reporting_progress_count: C(run),   // "12 of 48 projects" beside CPI and SPI
  };
}

export function investmentMetrics(rows) {
  const m = rows.filter(p => p.portfolio === "investment");
  const S = (f) => m.reduce((s, p) => s + Number(p[f] || 0), 0);
  return { total_projects: m.length, su_requested_total: S("su_requested_amount"), df_recommended_total: S("df_recommended_amount"), approved_total: S("bac"),
    released_total: S("amount_released"), payments_made_total: S("payments_made"), approved_count: m.filter(p => p.workflow_stage === "approved").length };
}

export const atRisk = (rows, today) => rows.filter(p => p.end_date && p.workflow_stage !== "closed" && day(p.end_date) - day(today) <= 20)
  .sort((a, b) => day(a.end_date) - day(b.end_date))
  .map(p => ({ id: p.id, code: p.code, name: p.name, campus: p.campus, workflow_stage: p.workflow_stage, df_recommended_amount: p.df_recommended_amount, end_date: p.end_date, days_remaining: day(p.end_date) - day(today) }));

export const sevOf = (pr, im) => pr === "high" && im === "high" ? "critical" : (pr === "high" && im === "medium") || (pr === "medium" && im === "high") ? "high" : pr === "low" && im === "low" ? "low" : "medium";
export const scored = (risks, projects) => risks.map(x => { const p = projects.find(q => q.id === x.project_id);
  const { _story, ...y } = x; return { ...y, project_name: p?.name ?? null, project_code: p?.code ?? null, project_campus: p?.campus ?? null, severity: sevOf(x.probability, x.impact) }; });

export function taskRollup(rows, fk) {
  const ids = [...new Set(rows.map(t => t[fk]))];
  return ids.map(id => { const lv = rows.filter(t => t[fk] === id && !rows.some(c => c.parent_id === t.id));
    const w = (t) => Math.max(t.end_date && t.start_date ? day(t.end_date) - day(t.start_date) : 0, 1);
    const W = lv.reduce((s, t) => s + w(t), 0);
    return { [fk]: id, task_count: lv.length, milestone_count: lv.filter(t => t.is_milestone).length, tasks_start: lv.map(t => t.start_date).filter(Boolean).sort()[0] || null,
      tasks_end: lv.map(t => t.end_date).filter(Boolean).sort().at(-1) || null, baseline_start: lv.map(t => t.baseline_start).filter(Boolean).sort()[0] || null,
      baseline_end: lv.map(t => t.baseline_end).filter(Boolean).sort().at(-1) || null, last_updated: lv.map(t => t.updated_at).filter(Boolean).sort().at(-1) || null,
      weighted_pct: W > 0 ? r(lv.reduce((s, t) => s + Number(t.pct_complete) * w(t), 0) / W, 1) : null }; });
}

export const pastSummary = (past, updates, users, today) => past.map(p => { const u = users.find(x => x.id === p.pm_user_id);
  const ups = updates.filter(m => m.past_project_id === p.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const st = ups.filter((m) => m.kind === "status").at(-1), rq = ups.filter((m) => m.kind === "status_request"), wait = rq.find((m) => !st || m.created_at > st.created_at);
  return { ...p, status_requested_at: rq.at(-1)?.created_at || null, status_requested_by: rq.at(-1)?.author_name || null, status_pending_since: wait?.created_at || null, status_at: st?.created_at || null, status_pct: st?.pct_complete ?? null, status_justification: st?.justification || null, status_by: st?.author_name || null,
    pm_name: u?.full_name || u?.username || null, pm_email: u?.email || null, update_count: ups.length, last_update_at: ups.at(-1)?.created_at || null,
    last_update_role: ups.at(-1)?.author_role || null, days_since_followup: p.last_followed_up ? day(today) - day(p.last_followed_up) : null }; });

// Lessons / benefits with the project's name and code (lessons_learned_full, benefits_realized_full).
export const withProject = (rows, projects) => rows.map(x => { const p = projects.find(q => q.id === x.project_id);
  return { ...x, project_name: p?.name ?? null, project_code: p?.code ?? null, project_campus: p?.campus ?? null }; });

/** benefit_realization_list: a project's benefit shows once it is finished (this year: closed; last year: not open on Past Projects). */
export const benefitList = (rows, projects, past) => rows.map((x) => ({ ...x, status: x.fiscal_year === "FY 26-27"
  ? (projects.find((p) => p.code === x.project_code)?.workflow_stage === "closed" ? "eligible" : "stage_open")
  : past.some((p) => p.code === x.project_code && p.status !== "closed") ? "open_past" : "eligible" }));
/** project_update_status: the latest request and the latest update of each project. */
export const updateStatus = (comments) => [...new Set(comments.filter((c) => c.kind === "update_request" || c.kind === "update").map((c) => c.project_id))].map((id) => {
  const of = (k) => comments.filter((c) => c.project_id === id && c.kind === k).sort((a, b) => a.created_at.localeCompare(b.created_at)), rq = of("update_request"), up = of("update").at(-1), q = rq.at(-1), wait = rq.find((x) => !up || x.created_at > up.created_at);
  return { project_id: id, request_id: q?.id || null, requested_at: q?.created_at || null, requested_by: q?.author_name || null, pending_since: wait?.created_at || null, update_id: up?.id || null, updated_at: up?.created_at || null, updated_by: up?.author_name || null, overall: up?.data?.overall || null, pct: up?.data?.pct ?? null }; });

/** Every view, worked out from the tables (in place). */
export function recomputeViews(t, today) {
  readLimits(t.settings);
  const projects = t.projects || [];
  const dash = dashboard(projects, today);
  t.project_metrics = projects.map(p => metrics(p, today));
  t.portfolio_dashboard = [dash];
  t.portfolio_metrics = [{ ...dash }];
  t.investment_metrics = [investmentMetrics(projects)];
  t.at_risk_projects = atRisk(projects, today);
  t.project_risks_scored = scored(t.project_risks || [], projects);
  t.project_task_rollup = taskRollup(t.project_tasks || [], "project_id");
  t.past_project_task_rollup = taskRollup(t.past_project_tasks || [], "past_project_id");
  t.past_project_summary = pastSummary(t.past_projects || [], t.past_project_updates || [], t.user_profiles || [], today);
  if (t.benefit_realization) t.benefit_realization_list = benefitList(t.benefit_realization, projects, t.past_projects || []);
  t.project_update_status = updateStatus(t.comments || []);
  if (t.lessons_learned) t.lessons_learned_full = withProject(t.lessons_learned, projects);
  if (t.benefits_realized) t.benefits_realized_full = withProject(t.benefits_realized, projects);
  return t;
}
