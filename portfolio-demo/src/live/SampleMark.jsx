// After an import a few pages still show the sample: what a project list does not bring (earlier years, SAP, purchases, benefits, the
// team's own tasks). They stay, because they show what the portal does; a small mark beside the page's title says whose records they are.
import { isOwnList } from "./ownData.js";
import { tables } from "../demoStore.js";

const KEPT = { past: "past_projects", allprojects: "sap_projects", sap: "sap_projects", inventory: "inventory_items", benefits: "benefit_realization", achievements: "pmo_achievements", goals: "pmo_tasks" };
/** true when this page shows the sample's records beside a visitor's own projects. */
export const showsSample = (page) => isOwnList() && !!KEPT[page] && (tables[KEPT[page]] || []).length > 0;

export function SampleMark({ T, page }) {
  if (!showsSample(page)) return null;
  return (
    <span data-sample-mark="" title="Your list brought the projects. These records are the demo's sample, to show what the page does."
      style={{ display: "inline-block", verticalAlign: "middle", marginLeft: 10, padding: "3px 9px", borderRadius: 99, border: `1px solid ${T.borderAccent || T.border}`, background: T.inputBg, color: T.textSoft || T.muted,
        fontFamily: "Inter, system-ui, sans-serif", fontSize: 11.5, fontWeight: 600, lineHeight: 1.3, letterSpacing: 0, whiteSpace: "nowrap" }}>Sample records</span>
  );
}
