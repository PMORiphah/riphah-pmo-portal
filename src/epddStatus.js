// When a PDD counts as approved on E-PDD. Its own cycle ends with the Head PMO; only then does SAP's begin: DF → ED → MT → approved (PMO, 29 Dec 2026).
// "PMO Approved": older PDDs, from before the Head PMO step. "All Approved": E-PDD's own last word. None of them makes a project approved: that is
// SAP's MT approval. The database says the same in
// project_has_deliverables() (20261229_head_pmo_approved.sql), the assistant in supabase/functions/ask/planner.ts and ai/intents.ts.
export const pddApproved = (status) => /^(?:(?:head )?pmo|all) approved$/i.test(String(status || "").trim());
