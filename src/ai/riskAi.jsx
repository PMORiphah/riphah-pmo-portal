// Super AI (preview only): one place for turning a risk suggestion (ai_suggestions kind 'risk') into a
// project_risks row and for showing it. Used by the project Risks tab (ProjectAi.jsx) and AI Studio.
// ai-jobs and the `ai` draft write the mitigation as `mitigation_plan`; older fixtures used `mitigation`.
import { TYPE, R } from "../theme.js";

export const todayPkt = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
export const LEVEL = (v) => { const x = String(v || "").toLowerCase();
  return /^(h|crit|very h|severe)/.test(x) ? "high" : /^l/.test(x) ? "low" : "medium"; };
export const CATS = ["financial", "schedule", "technical", "vendor", "regulatory", "resource", "safety"];
export const CAT = (v) => { const x = String(v || "").toLowerCase().trim();
  if (CATS.includes(x)) return x;
  if (/vendor|contract|supplier|procure/.test(x)) return "vendor";
  if (/financ|budget|cost|money|fund/.test(x)) return "financial";
  if (/sched|time|delay|deadline/.test(x)) return "schedule";
  if (/regulat|complian|legal|approv|permit|accredit/.test(x)) return "regulatory";
  if (/resourc|staff|people|manpower|hr\b/.test(x)) return "resource";
  if (/safe|health|hse|fire/.test(x)) return "safety";
  return "technical"; };
export const SEV_TONE = (T, p, i) => { const s = (p === "high" && i === "high") ? 3 : (p === "high" || i === "high") && (p !== "low" && i !== "low") ? 2 : 1;
  return s === 3 ? T.danger : s === 2 ? (T.orange || T.warning) : T.warning; };
export const CAT_LABEL = { financial:"Financial", schedule:"Schedule", technical:"Technical", vendor:"Vendor / Contractor", regulatory:"Regulatory", resource:"Resource", safety:"Safety" };
export const LVL_LABEL = { low:"Low", medium:"Medium", high:"High" };

/** The mitigation text of a risk suggestion body, whichever key it was written under. */
export const riskMitigation = (b) => (b && (b.mitigation_plan ?? b.mitigation)) || null;

/** project_risks insert for an accepted suggestion: same columns and values as the Risk Register's own form. */
export function riskPayload(b, s, projectId, session) {
  return { project_id: projectId, title: (b.title || s.title || "").slice(0, 300), description: b.description || null,
    category: CAT(b.category), probability: LEVEL(b.probability), impact: LEVEL(b.impact), status: "open",
    owner: null, mitigation_plan: riskMitigation(b), date_identified: todayPkt(), date_last_reviewed: todayPkt(),
    created_by_name: session.username || session.full_name };
}

/** Body of a suggested-risk card: description, chips (category, probability, impact), then the mitigation. */
export function RiskDetail({ T, b }) {
  const p = LEVEL(b.probability), i = LEVEL(b.impact), m = riskMitigation(b);
  return <>
    {b.description && <span style={{ display:"block" }}>{b.description}</span>}
    <span style={{ display:"flex", flexWrap:"wrap", gap:6, marginTop:6 }}>
      {[CAT_LABEL[CAT(b.category)], `Probability ${LVL_LABEL[p]}`, `Impact ${LVL_LABEL[i]}`].map(t =>
        <span key={t} style={{ ...TYPE.caption, color:T.textSoft || T.text, padding:"1px 8px", borderRadius:R.pill, border:`1px solid ${T.border}` }}>{t}</span>)}
    </span>
    {m && <span style={{ display:"block", marginTop:6 }}><b style={{ color:T.textSoft || T.text }}>Mitigation: </b>{m}</span>}
  </>;
}
