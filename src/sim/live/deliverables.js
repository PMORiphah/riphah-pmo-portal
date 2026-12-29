// Which projects have the Deliverables tab, worked out as the database does (project_has_deliverables, 20261229_head_pmo_approved.sql).
// PUBLIC, pure, no data.
import { pddApproved } from "../../epddStatus.js";
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
/** CAPEX, and: a linked PDD that is approved on E-PDD, or a file (any kind) named PDD…, EPDD… or …charter…, or a line added from a change
 *  request that is still in the list. Sorted ids. */
export function deliverablesIds(tables) {
  const capex = new Set((tables.projects || []).filter((p) => p.portfolio === "capex").map((p) => p.id));
  const yes = new Set();
  for (const e of tables.epdd_pdds || []) {
    if (e.linked_project_id && pddApproved(e.epdd_status)) yes.add(e.linked_project_id);
  }
  for (const a of tables.project_attachments || []) {
    const n = a.file_name;
    if (typeof n === "string" && (/^pdd/i.test(n) || /^epdd/i.test(n) || /charter/i.test(n))) yes.add(a.project_id);
  }
  for (const d of tables.project_deliverables || []) if (d.source === "pcr" && !d.superseded) yes.add(d.project_id);
  return [...yes].filter((id) => capex.has(id)).sort(cmp);
}
