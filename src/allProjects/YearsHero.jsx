// The top of All Projects: the headline and the picture of all the years.
import { LibraryBig } from "lucide-react";
import { SP, R, DATA, BRAND, STEP } from "../theme.js";
import { PageHero, fmtM } from "../ds.jsx";

const M = (v) => (v ? fmtM(v) : "0");
/** years: byYear(all rows), oldest first · active: the chosen year or null · match: Set of IDs the other filters leave, or null
 *  shown: totals of what the list shows · onPick(year | null) · onOpen(sap id) */
export function YearsHero({ T, compact, years, all, shown, active, match, sync, onPick, onOpen }) {
  const max = Math.max(1, ...years.map((y) => y.released));
  return <>
    <PageHero T={T} kicker="SAP · every fiscal year" icon={LibraryBig} title={`${all.count} projects since ${years[0]?.label || ""}`} sub={sync ? `SAP figures of ${sync.report_date}` : ""}
      kpis={[["Released", shown.released, STEP.released], ["Spent", shown.spent, DATA.positive], ["Ordered", shown.ordered, DATA.warning], ["Left", shown.left, BRAND.blueBright]].map(([label, v, color]) => ({ label, value: M(v), color }))} />
    <div data-years-picture="" style={{ display: "flex", alignItems: "flex-end", gap: SP.sm, height: compact ? 180 : 260, background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.lg, padding: SP.lg }}>
      {years.map((y) => <button key={y.year ?? "none"} type="button" data-year={y.year ?? "none"} aria-pressed={active === y.year} onClick={() => onPick(active === y.year ? null : y.year)}
        style={{ flex: 1, minWidth: 0, height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 6, background: "none", border: 0, color: T.muted, cursor: "pointer", fontSize: 12 }}>
        <span>{M(y.released)}</span><span style={{ height: `${(y.released / max) * 75}%`, minHeight: 3, borderRadius: 6, background: STEP.released, opacity: active == null || active === y.year ? 1 : 0.3 }} /><span>{y.short}</span></button>)}
    </div>
  </>;
}
