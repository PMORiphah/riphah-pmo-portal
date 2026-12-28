// Reads everything All Projects needs, with the signed-in person's own access: what they may not read simply stays away.
const PAGE = 1000;
const BASE = "sap_id,description,launch_year,total_budget,released,commitment,expenditure,status,first_seen,seen_at,prior_released,removed";
const FULL = `${BASE},budget_year,available_budget,planned_qty,actual_qty,utilization_display`;

/** Which reading of SAP the figures come from: a new sync, or the same figures read once more, changes it. */
export const reading = (sync) => (sync ? `${sync.captured_at} ${sync.last_same_at || ""}` : "");
export const lastReading = (supa, token) => supa("/rest/v1/sap_syncs?select=captured_at,last_same_at&order=captured_at.desc&limit=1", {}, token).then((r) => reading(r[0]));

export async function loadAll(supa, token) {
  const get = (p) => supa(`/rest/v1/${p}`, {}, token), soft = (p, none = []) => get(p).catch(() => none);
  const pages = async (cols) => { const out = []; for (let off = 0; ; off += PAGE) { const r = await get(`sap_projects?select=${cols}&removed=is.false&order=sap_id.asc&limit=${PAGE}&offset=${off}`); out.push(...r); if (r.length < PAGE) return out; } };
  // Until the database change of 28 Dec 2026 is applied, SAP's extra columns do not exist: show the rest.
  const [sap, syncs, breakdowns, projects, past, carry, benefits, sites, costCentres] = await Promise.all([
    pages(FULL).catch(() => pages(BASE)), get("sap_syncs?select=*&order=captured_at.desc&limit=5"), soft("sap_breakdowns?select=view,n,columns,rows&order=view.asc,n.asc"),
    soft("projects?select=id,code,name,campus,portfolio,workflow_stage,amount_released,df_recommended_amount,bac,payments_made,pct_complete,start_date,end_date,actual_end_date&order=code.asc"),
    soft("past_projects?select=id,code,name,campus,fiscal_year,status,approved_amount,released_amount&order=code.asc"),
    soft("carry_forward_projects?select=code,name,amount,status"), soft("benefit_realization_list?select=project_code,category,budget,revenue,revenue_as_of,description,status&removed=is.false"),
    supa("/rest/v1/rpc/sap_sites", { method: "POST", body: "{}" }, token).catch(() => soft("settings?select=value&key=eq.inventory_profit_centres").then((r) => r?.[0]?.value || null)),
    soft("cost_centers?select=name"),
  ]);
  return { sap, syncs, breakdowns, projects, past, carry, benefits, sites, costCentres };
}
