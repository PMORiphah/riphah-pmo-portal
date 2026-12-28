// Sample presentations: the figures, worked out from the demo's own data at the moment a deck is opened, in the visitor's
// currency and words. Nothing is typed in: change a project in the portal and the deck says so.
const D = (s) => Date.parse(String(s).slice(0, 10) + "T00:00:00Z"), DAY = 864e5;
const sum = (a, f) => a.reduce((s, x) => s + (Number(f(x)) || 0), 0);
const by = (a, f) => { const m = new Map(); for (const x of a) { const k = f(x); (m.get(k) || m.set(k, []).get(k)).push(x); } return m; };

/** How many proposals were checked, and how many had nothing to correct at the first look. */
function checks(pdds, reviews) {
  const first = new Map(); for (const r of [...reviews].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))) if (r.verdict && !first.has(r.pdd_id)) first.set(r.pdd_id, r.verdict);
  return { n: pdds.length, ready: [...first.values()].filter((v) => /ready/i.test(v)).length };
}

export function deckData(tables, { brand, words, media, today }) {
  const t = (n) => tables[n] || [], rate = brand.rate || 1, c = (v) => (Number(v) || 0) / rate, now = D(today);
  const users = new Map(t("user_profiles").map((u) => [u.id, u.full_name])), pm = new Map(); for (const a of t("project_assignments")) if (!pm.has(a.project_id)) pm.set(a.project_id, users.get(a.user_id));
  const all = t("projects").map((p) => ({ id: p.id, code: p.code, name: p.name, site: p.campus, stage: p.workflow_stage, df: c(p.df_recommended_amount), bac: c(p.bac), rel: c(p.amount_released), paid: c(p.payments_made), done: Number(p.pct_complete) || 0,
    start: p.start_date, end: p.end_date, finished: p.actual_end_date, relDate: p.budget_release_date, pm: pm.get(p.id) || null, capex: p.portfolio === "capex", asked: c(p.su_requested_amount) }));
  const P = all.filter((p) => p.capex).sort((a, b) => b.df - a.df), name = new Map(all.map((p) => [p.id, p]));
  const ok = P.filter((p) => p.stage === "approved" || p.stage === "closed"), running = P.filter((p) => p.stage === "approved");
  const kpi = t("settings").find((s) => s.key === "dashboard_kpis")?.value || {}, list = kpi.su_requested?.list || [];
  const months = [...by(t("project_cashflows").filter((r) => r.bucket !== "investment"), (r) => r.month.slice(0, 7))].sort((a, b) => a[0].localeCompare(b[0])).map(([m, r]) => ({ m, v: c(sum(r, (x) => x.amount)) }));
  const releases = P.filter((p) => p.relDate && p.rel).sort((a, b) => a.relDate.localeCompare(b.relDate)).map((p) => ({ d: p.relDate, v: p.rel, name: p.name }));
  const sites = [...by(P, (p) => p.site)].map(([site, r]) => ({ site, n: r.length, df: sum(r, (p) => p.df) })).sort((a, b) => b.df - a.df);
  const stage = (...k) => { const r = P.filter((p) => k.includes(p.stage)); return { n: r.length, v: sum(r, (p) => p.df), top: r[0] }; };
  const W = { low: 1, medium: 2, high: 3, critical: 4 };
  const risks = t("project_risks").filter((r) => r.status !== "closed").map((r) => ({ title: r.title, p: W[r.probability] || 1, i: W[r.impact] || 1, owner: r.owner, fix: r.mitigation_plan, project: name.get(r.project_id)?.name || "", df: name.get(r.project_id)?.df || 0 }))
    .sort((a, b) => b.p * b.i - a.p * a.i || b.df - a.df);
  const skill = P.find((p) => /skills lab/i.test(p.name)) || running[0] || P[0], sid = skill?.id;
  const pdd = t("epdd_pdds").find((x) => x.linked_project_id === sid), tasks = t("project_tasks").filter((x) => x.project_id === sid);
  const lines = (pdd?.pdd?.items || []).map((x) => ({ name: x.description, qty: x.qty, v: c(x.total) }));
  const photo = (k) => { const e = Object.entries(media || {}).find(([n]) => n.includes(k)); return e ? e[1] : null; };
  const past = t("sap_projects").length, inv = t("inventory_items").length;
  return {
    org: brand.name?.trim() || "Your Organisation", colors: brand.colors, logo: brand.logo, currency: brand.currency || "USD", words, today, now,
    projects: P, running, sites, months, releases, risks, investments: all.filter((p) => !p.capex).length,
    total: sum(P, (p) => p.df), asked: list.length ? c(sum(list, (x) => x.amount)) : sum(P, (p) => p.asked), proposals: list.length || P.length,
    approved: sum(ok, (p) => p.bac), approvedN: ok.length, released: sum(P, (p) => p.rel), paid: sum(P, (p) => p.paid),
    stages: { prep: stage("pdd_not_submitted", "identified"), df: stage("df_review"), ed: stage("ed_review"), mt: stage("mt_review"), approved: stage("approved"), closed: stage("closed") },
    soon: running.filter((p) => D(p.end) >= now && D(p.end) <= now + 92 * DAY).sort((a, b) => a.end.localeCompare(b.end)), late: running.filter((p) => D(p.end) < now && !p.finished),
    waiting: running.filter((p) => !p.rel), managers: new Set(P.map((p) => p.pm).filter(Boolean)).size, sapCount: past, inventory: inv,
    skill: skill && { ...skill, pdd, lines, tasks: tasks.filter((x) => x.start_date).map((x) => ({ name: x.name, s: x.start_date, e: x.end_date, bs: x.baseline_start, be: x.baseline_end, pct: Number(x.pct_complete) || 0, owner: x.owner, mile: !!x.is_milestone, group: x.parent_id })),
      risk: risks.find((r) => r.project === skill.name), deliverables: t("project_deliverables").filter((x) => x.project_id === sid && !x.superseded).map((x) => ({ name: x.title, qty: x.qty, unit: x.unit, got: x.status === "delivered" })) },
    checks: checks(t("epdd_pdds"), t("epdd_reviews")), photo,
  };
}
