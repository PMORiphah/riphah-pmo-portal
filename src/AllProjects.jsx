// All Projects (PMO, 27 Dec 2026): every SAP project of every fiscal year, from the PMO's PS Dashboard sync, beside what the
// portal holds under the same ID. Read only. PMO and Head PMO; senior management when the PMO opens it (can_view_sap).
// The portal itself stays about FY 2026-27: nothing here feeds the dashboard, Projects or the reports.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Database, RefreshCw, Search } from "lucide-react";
import { SP, R } from "./theme.js";
import { Button, EmptyState, Input } from "./ui.jsx";
import { DataTable, NameCell, fmtM } from "./ds.jsx";
import { loadAll } from "./allProjects/load.js";
import { shape, byYear, filterRows, sortRows, totals } from "./allProjects/data.js";
import { YearsHero } from "./allProjects/YearsHero.jsx";

const NONE = { year: null, org: "", site: "", status: "", place: "", over: false, q: "" };
const full = (v) => Math.round(Number(v) || 0).toLocaleString("en");

export function AllProjectsPage({ T, session, supa, isCompact: compact, initialOpen, onInitialOpened, onOpenProject, onOpenPast }) {
  const [d, setD] = useState(null), [err, setErr] = useState(null), [f, setF] = useState(NONE), [limit, setLimit] = useState(60), [open, setOpen] = useState(null);
  const load = useCallback(() => loadAll(supa, session.access_token).then((r) => { setD(r); setErr(null); }).catch((e) => setErr(e?.message || "The SAP figures could not be loaded.")), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (initialOpen) { setOpen(initialOpen); onInitialOpened?.(); } }, [initialOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => (d ? shape(d) : []), [d]), years = useMemo(() => byYear(rows), [rows]), all = useMemo(() => totals(rows), [rows]);
  const other = useMemo(() => filterRows(rows, { ...f, year: null }), [rows, f]);
  const match = useMemo(() => (other.length === rows.length ? null : new Set(other.map((r) => r.id))), [other, rows]);
  const list = useMemo(() => sortRows(filterRows(other, { year: f.year }), "released", "desc"), [other, f.year]);
  const shown = useMemo(() => totals(list), [list]);

  const shell = (kids) => <div className="pmo-scroll" data-all-scroll="" style={{ flex: 1, minHeight: 0, overflow: "auto", background: T.pageFill }}><div data-page="allprojects" style={{ padding: compact ? SP.md : SP.xl, display: "flex", flexDirection: "column", gap: compact ? SP.lg : SP.xl }}>{kids}</div></div>;
  if (err) return shell(<EmptyState T={T} icon={Database} tone={T.warning} title="The SAP projects could not be loaded" message={err} action={<Button T={T} variant="ghost" icon={RefreshCw} onClick={load}>Try again</Button>} />);
  if (!d) return shell(<div className="pmo-skeleton" style={{ height: 260, borderRadius: R.xl, background: T.card2 }} />);
  if (!rows.length) return shell(<EmptyState T={T} icon={Database} title="No SAP projects yet" message="They appear here after the PMO's next sync from the PS Dashboard." />);
  return shell(<>
    <YearsHero T={T} compact={compact} years={years} all={all} shown={shown} active={f.year} match={match} sync={d.syncs[0]} onPick={(year) => setF({ ...f, year })} onOpen={setOpen} />
    <Input T={T} icon={Search} value={f.q} onChange={(e) => { setF({ ...f, q: e.target.value }); setLimit(60); }} onClear={() => setF({ ...f, q: "" })} placeholder="Search a name or SAP ID…" aria-label="Search all projects" style={{ maxWidth: 420 }} />
    <DataTable T={T} rows={list.slice(0, limit)} rowKey={(r) => r.id} rowProps={(r) => ({ "data-all-row": r.id })} onRowClick={(r) => setOpen(r.id)} style={{ background: T.surface, border: `1px solid ${T.border}` }} cardTitle={(r) => r.name} cardCode={(r) => r.id}
      columns={[{ key: "p", label: "Project", render: (r) => <NameCell T={T} name={r.name} code={r.id} /> }, { key: "y", label: "Year", render: (r) => r.year ? `FY ${r.year}` : "" }, { key: "r", label: "Released", align: "right", render: (r) => full(r.released) }, { key: "l", label: "Left", align: "right", render: (r) => fmtM(r.left) }]} />
    {list.length > limit && <Button T={T} variant="ghost" size="sm" onClick={() => setLimit(limit + 120)}>Show more ({list.length - limit} left)</Button>}
  </>);
}
