// Pure portfolio facts for the `ai` ask action (Super AI round 2, 22 Dec 2026). No Deno APIs, no network.
// The database (through the caller's own RLS-scoped reads) gives the rows; this module computes every count, total,
// breakdown and ranking in code, and the model only narrates them. Why: the assistant test (ai_test_runs, 22 Dec)
// refused or got wrong portfolio-wide questions (CAPEX count and DF total, total released, approved = stage approved
// or closed, investment totals, payments made) because the material held only per-project rows and the model is
// (rightly) told never to add them up.
type Row = Record<string, any>;

export const STAGE: Record<string, string> = { pdd_not_submitted: "PDD not submitted", identified: "Identified", mt_review: "MT review",
  ed_review: "ED review", df_review: "DF review", approved: "Approved", closed: "Closed" };
const STAGE_ORDER = ["identified", "pdd_not_submitted", "mt_review", "ed_review", "df_review", "approved", "closed"];
// PMO rule (29 Sep 2026): approved = stage approved or closed; not approved = the five pre-approval stages (never closed).
export const APPROVED_STAGES = ["approved", "closed"];
export const PRE_APPROVAL = ["identified", "pdd_not_submitted", "mt_review", "ed_review", "df_review"];

const num = (v: unknown) => { const n = Number(v); return isFinite(n) ? n : 0; };
const money = (v: unknown) => num(v).toLocaleString("en-US", { maximumFractionDigits: 2 });
/** A figure as the database gives it, plus the same figure in millions (1 and 2 decimals) so "727.2M" is grounded. */
export const fig = (v: unknown) => {
  const n = num(v);
  return Math.abs(n) >= 100_000 ? `${money(n)} (${(n / 1e6).toFixed(1)}M, ${(n / 1e6).toFixed(2)}M)` : money(n);
};
export const isInvestment = (p: Row) => String(p.portfolio ?? "") === "investment";
const label = (p: Row) => `${p.code && p.code !== "-" ? String(p.code).trim() + " " : ""}${String(p.name ?? "").trim()}`;
const sum = (xs: Row[], f: string) => xs.reduce((a, r) => a + num(r[f]), 0);
export type Totals = { count: number; df: number; approved: number; released: number; payments: number };
export function totals(xs: Row[]): Totals {
  return { count: xs.length, df: sum(xs, "df_recommended_amount"), approved: sum(xs, "bac"), released: sum(xs, "amount_released"), payments: sum(xs, "payments_made") };
}
export const totalsText = (t: Totals) =>
  `${t.count} projects | DF recommended ${fig(t.df)} | approved budget (BAC) ${fig(t.approved)} | released ${fig(t.released)} | payments made ${fig(t.payments)}`;
const budgetType = (p: Row) => /non/i.test(String(p.project_type ?? "")) ? "Non-Budgeted" : /budgeted/i.test(String(p.project_type ?? "")) ? "Budgeted" : "not set";

// ---------- question filters ----------
const STAGE_RX: [string, RegExp][] = [["mt_review", /\bmt\s*review\b/i], ["ed_review", /\bed\s*review\b/i], ["df_review", /\bdf\s*review\b/i],
  ["identified", /\bidentified\s+(stage|projects?)\b|\b(at|in)\s+(the\s+)?identified\b/i],
  ["pdd_not_submitted", /\bpdds?\s*(is\s*|are\s*|has\s*|have\s*)?(not|never)\s*(yet\s*)?(been\s*)?submitted\b|\b(not|never)\s+(yet\s+)?submitted\s+(their\s+|the\s+|a\s+|its\s+|any\s+)?pdds?\b|\bwithout\s+(a\s+|any\s+)?pdds?\b|\bno\s+pdds?\b|\bpdds?\s+(not\s+in|pending|missing)\b/i],
  ["closed", /\bclosed\b/i]];
const NOT_APPROVED_RX = /\b(not\s+(yet\s+)?approved|unapproved|pending\s+approval|awaiting\s+approval)\b/i;
const BOTH_RX = /\bapproved\s+(or|and|\/|&)\s+closed\b|\bclosed\s+(or|and|\/|&)\s+approved\b/i;
// "at Approved", "in the approved stage", "approved stage": the stage itself, not approved-or-closed.
const AT_APPROVED_RX = /\b(at|in)\s+(the\s+)?approved\b(?!\s+(budget|amount|bac)\b)|\bapproved\s+stage\b|\bstage\s+(is\s+)?approved\b/i;
const APPROVED_RX = /\bapproved\s+(capex\s+|investment\s+|fy\s*26-27\s+)?projects?\b|\bprojects?\s+((that|which)\s+(are|were|have\s+been)\s+|already\s+)?approved\b|\b(are|were|got|is)\s+approved\b|\bhow\s+many\s+(are\s+)?approved\b/i;

export function stagesIn(q: string): string[] {
  const out = new Set(STAGE_RX.filter(([, rx]) => rx.test(q)).map(([k]) => k));
  if (NOT_APPROVED_RX.test(q)) { PRE_APPROVAL.forEach((x) => out.add(x)); out.delete("closed"); }
  else if (BOTH_RX.test(q)) { out.add("approved"); out.add("closed"); }
  else if (AT_APPROVED_RX.test(q)) out.add("approved");
  else if (APPROVED_RX.test(q)) { out.add("approved"); out.add("closed"); }
  return STAGE_ORDER.filter((s) => out.has(s));
}
const campusKey = (x: unknown) => String(x ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
export function campusesIn(q: string, projects: Row[]): string[] {
  const qk = ` ${q.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `, qc = campusKey(q);
  return [...new Set(projects.map((p) => String(p.campus ?? "")).filter(Boolean))]
    .filter((cp) => { const k = campusKey(cp); return k.length >= 2 && (qk.includes(` ${cp.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `) || (/\d/.test(k) && qc.includes(k))); });
}
export function managersIn(q: string, projects: Row[]): string[] {
  const ql = q.toLowerCase();
  const names = [...new Set(projects.flatMap((p) => (p.pms ?? []) as string[]))];
  return names.filter((n) => {
    if (ql.includes(n.toLowerCase())) return true;
    // a distinctive part of the name ("Nouman", "Tahir"), not a title
    const parts = n.replace(/\(.*?\)/g, " ").split(/[\s.]+/).filter((w) => w.length >= 4 && !/^(engr|syed|muhammad|mohammad|brig|major|capt|prof)$/i.test(w));
    return parts.some((w) => new RegExp(`\\b${w.replace(/[^a-z0-9]/gi, "")}\\b`, "i").test(q));
  });
}

/** Group named in the question (stage / campus / manager), computed in code. Null when the question names none. */
export function selectionFor(projects: Row[], q: string): { text: string; rows: Row[] } | null {
  const stages = stagesIn(q), camps = campusesIn(q, projects), mgrs = managersIn(q, projects);
  if (!stages.length && !camps.length && !mgrs.length) return null;
  const pick = projects.filter((r) => (!stages.length || stages.includes(String(r.workflow_stage))) &&
    (!camps.length || camps.includes(String(r.campus ?? ""))) && (!mgrs.length || ((r.pms ?? []) as string[]).some((n) => mgrs.includes(n))));
  const capex = pick.filter((r) => !isInvestment(r)), inv = pick.filter(isInvestment);
  const filter = [stages.map((s) => STAGE[s] ?? s).join(" or "), camps.join(" or "), mgrs.length ? `managed by ${mgrs.join(" or ")}` : ""].filter(Boolean).join(", ");
  const list = (xs: Row[]) => xs.map((r) => `${label(r)} [${STAGE[r.workflow_stage] ?? r.workflow_stage ?? ""}; DF ${money(r.df_recommended_amount)}; approved ${money(r.bac)}; released ${money(r.amount_released)}; paid ${money(r.payments_made)}; planned end ${r.end_date ?? "-"}]`).join(" | ") || "none";
  const text = `<selection note="the group named in the question, counted and totalled in code; authoritative" filter="${filter}">\n` +
    `CAPEX: ${totalsText(totals(capex))}\nInvestment: ${totalsText(totals(inv))}\nCAPEX and investment together: ${totalsText(totals(pick))}\n` +
    `CAPEX projects (${capex.length}): ${list(capex)}\nInvestment projects (${inv.length}): ${list(inv)}\n</selection>`;
  return { text, rows: pick };
}

/** Portfolio-wide facts for every project the reader may see (rows already RLS-scoped). */
const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 86400_000).toISOString().slice(0, 10);
export function factsBlock(projects: Row[], today: string): string {
  const capex = projects.filter((p) => !isInvestment(p)), inv = projects.filter(isInvestment);
  const L: string[] = [];
  L.push(`<facts note="computed in code from every project this reader may see; authoritative; quote these counts and totals, never add up rows yourself">`);
  L.push(`Columns of every total: count | DF recommended | approved budget (BAC) | released | payments made. "Approved projects" = stage Approved or Closed.`);
  L.push(`Portfolio: CAPEX ${totalsText(totals(capex))}`);
  L.push(`Portfolio: Investment ${totalsText(totals(inv))}`);
  L.push(`Portfolio: CAPEX and investment together ${totalsText(totals(projects))}`);
  const ap = (xs: Row[]) => xs.filter((p) => APPROVED_STAGES.includes(p.workflow_stage));
  const na = (xs: Row[]) => xs.filter((p) => PRE_APPROVAL.includes(p.workflow_stage));
  L.push(`Approved projects (stage Approved or Closed), CAPEX: ${totalsText(totals(ap(capex)))}`);
  L.push(`Approved projects (stage Approved or Closed), Investment: ${totalsText(totals(ap(inv)))}`);
  L.push(`Not approved (the five pre-approval stages), CAPEX: ${totalsText(totals(na(capex)))}`);
  for (const [nm, xs] of [["CAPEX", capex], ["Investment", inv]] as [string, Row[]][]) {
    if (!xs.length) continue;
    L.push(`${nm} by stage:`);
    for (const s of STAGE_ORDER) { const r = xs.filter((p) => p.workflow_stage === s); if (r.length) L.push(`- ${STAGE[s]}${s === "approved" ? " (this stage only, without Closed)" : ""}: ${totalsText(totals(r))}`); }
    const other = xs.filter((p) => !STAGE_ORDER.includes(p.workflow_stage)); if (other.length) L.push(`- stage not set: ${totalsText(totals(other))}`);
  }
  L.push(`CAPEX by budget type: ${["Budgeted", "Non-Budgeted", "not set"].map((t) => { const r = capex.filter((p) => budgetType(p) === t); return r.length ? `${t} ${r.length} (DF ${fig(sum(r, "df_recommended_amount"))})` : ""; }).filter(Boolean).join("; ")}`);
  const camps = [...new Set(capex.map((p) => String(p.campus ?? "") || "no campus"))];
  const byCamp = camps.map((c) => ({ c, r: capex.filter((p) => (String(p.campus ?? "") || "no campus") === c) }))
    .sort((a, b) => sum(b.r, "df_recommended_amount") - sum(a.r, "df_recommended_amount"));
  L.push(`CAPEX by campus/site (largest DF first):`);
  byCamp.forEach(({ c, r }, i) => L.push(`${i + 1}. ${c}: ${totalsText(totals(r))} | approved projects ${ap(r).length} | PDD not submitted ${r.filter((p) => p.workflow_stage === "pdd_not_submitted").length}`));
  const mgr = new Map<string, Row[]>();
  for (const p of capex) for (const n of (p.pms ?? []) as string[]) mgr.set(n, [...(mgr.get(n) ?? []), p]);
  if (mgr.size) {
    L.push(`CAPEX by project manager (a project with two managers counts for each; most projects first):`);
    [...mgr].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
      .forEach(([n, r]) => L.push(`- ${n}: ${totalsText(totals(r))}`));
  }
  const top = (f: string, n = 10) => [...capex].filter((p) => num(p[f]) > 0).sort((a, b) => num(b[f]) - num(a[f])).slice(0, n)
    .map((p, i) => `${i + 1}. ${label(p)} (${p.campus ?? ""}): ${fig(p[f])}`).join("; ") || "none";
  L.push(`Top CAPEX by DF recommended: ${top("df_recommended_amount")}`);
  L.push(`Top CAPEX by released: ${top("amount_released")}`);
  L.push(`Top CAPEX by payments made: ${top("payments_made")}`);
  const names = (xs: Row[]) => xs.map(label).join(" | ") || "none";
  const noDate = capex.filter((p) => num(p.amount_released) > 0 && !p.budget_release_date);
  const relNotAp = capex.filter((p) => PRE_APPROVAL.includes(p.workflow_stage) && num(p.amount_released) > 0);
  const noPm = capex.filter((p) => !((p.pms ?? []) as string[]).length);
  const late = capex.filter((p) => p.workflow_stage === "approved" && p.end_date && String(p.end_date) < today && !p.actual_end_date);
  L.push(`CAPEX with budget released but no budget release date: ${noDate.length}: ${names(noDate)}`);
  L.push(`CAPEX not approved but with budget released: ${relNotAp.length}, released ${fig(sum(relNotAp, "amount_released"))}: ${names(relNotAp)}`);
  L.push(`CAPEX with no project manager: ${noPm.length}: ${names(noPm)}`);
  // Approved budget not yet released (approved projects only), computed here so the model never subtracts (sweep, 22 Dec 2026).
  const apc = ap(capex);
  const short = apc.filter((p) => num(p.bac) - num(p.amount_released) > 0.5).sort((a, b) => (num(b.bac) - num(b.amount_released)) - (num(a.bac) - num(a.amount_released)));
  L.push(`Approved CAPEX projects: approved budget (BAC) ${fig(sum(apc, "bac"))} minus released ${fig(sum(apc, "amount_released"))} = still to be released ${fig(sum(apc, "bac") - sum(apc, "amount_released"))}; ` +
    `projects with approved budget not fully released: ${short.length}: ${short.map((p) => `${label(p)} (approved ${fig(p.bac)}, released ${fig(p.amount_released)}, still to release ${fig(num(p.bac) - num(p.amount_released))})`).join(" | ") || "none"}`);
  const pcr = projects.filter((p) => p.pcr === true);
  L.push(`Projects marked PCR (Project Change Request ticked in the portal): ${pcr.length}: ${names(pcr)}`);
  const soon = capex.filter((p) => p.end_date && !p.actual_end_date && String(p.end_date) >= today && String(p.end_date) <= addDays(today, 30))
    .sort((a, b) => String(a.end_date).localeCompare(String(b.end_date)));
  L.push(`CAPEX with planned finish in the next 30 days (${today} to ${addDays(today, 30)}), no actual finish: ${soon.length}: ${soon.map((p) => `${label(p)} (${p.campus ?? ""}, ${STAGE[p.workflow_stage] ?? p.workflow_stage}, end ${p.end_date}, ${num(p.pct_complete)}%)`).join(" | ") || "none"}`);
  L.push(`CAPEX at stage Approved whose planned finish (before ${today}) has passed with no actual finish (overdue / late): ${late.length}: ${late.map((p) => `${label(p)} (${p.campus ?? ""}, end ${p.end_date}, ${num(p.pct_complete)}%)`).join(" | ") || "none"}`);
  L.push(`</facts>`);
  return L.join("\n");
}
