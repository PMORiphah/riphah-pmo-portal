// SAP check (PMO, 23 Dec 2026): SAP's figures from the PS Dashboard beside the portal's. PMO and Head PMO only (RLS on
// sap_projects). Nothing changes by itself: "Use SAP figure" is the PMO's own edit of that one project, "Leave as is" puts
// the difference aside until SAP's figure moves again. SapCard is the small block on a project's page.
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Database, RefreshCw, Search, TrendingDown, TriangleAlert, Activity, ListChecks, Table2 } from "lucide-react";
import { TYPE, SP, R, BRAND, DATA, STEP } from "./theme.js";
import { Button, Dialog, EmptyState, Input, useViewport } from "./ui.jsx";
import { PageHero, HeroSwitch, SectionHead, DataTable, NameCell, hueText, fmtM, fmtPKR, toast } from "./ds.jsx";
import { canEditPmo } from "./headView.js";
import { sapDifferences, placeAll, totals, available, releasedThisYear } from "./sapData.js";
import { isLate, useFollow } from "./pmoSync.js";
import { lastReading, reading } from "./allProjects/load.js";

const SPENT = DATA.positive, ORDERED = DATA.warning, LEFT = BRAND.blueBright;
const num = (v) => Number(v) || 0;
const full = (v) => Math.round(num(v)).toLocaleString("en");
const when = (s) => (s ? new Date(s).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Karachi" }) : "never");
const day = (s) => new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Karachi" });
const M = (v) => (num(v) ? fmtM(num(v)) : "0"), P = (v) => (num(v) ? fmtPKR(num(v)) : "PKR 0");
const FIELD = { released: "Released", spent: "Spent", commitment: "Ordered", expenditure: "Spent", total_budget: "Budget in SAP" };
const COLS = "sap_id,description,launch_year,total_budget,released,commitment,expenditure,status,changed_at,seen_at,prior_released,kept,removed";
const PAGE = 1000;

const parts = (s) => [{ value: num(s.expenditure), color: SPENT }, { value: num(s.commitment), color: ORDERED }, { value: Math.max(0, available(s)), color: LEFT }];

/** Spent, ordered and left as one bar with its figures. */
function Split({ T, s, big }) {
  const left = available(s), items = [["Spent", s.expenditure, SPENT], ["Ordered", s.commitment, ORDERED], [left < 0 ? "Over by" : "Left", Math.abs(left), left < 0 ? DATA.danger : LEFT]];
  const sum = Math.max(1, num(s.expenditure) + num(s.commitment) + Math.max(0, left));
  return (
    <div>
      <div role="img" aria-label={items.map(([l, v]) => `${l} PKR ${full(v)}`).join(", ")} style={{ display: "flex", gap: 2, height: big ? 10 : 6, borderRadius: R.pill, overflow: "hidden", background: T.border }}>
        {parts(s).map((p, i) => p.value > 0 && <span key={i} style={{ width: `${(p.value / sum) * 100}%`, minWidth: 2, background: left < 0 && i === 0 ? SPENT : p.color }} />)}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: big ? "10px 22px" : "4px 14px", marginTop: big ? 12 : 6 }}>
        {items.map(([l, v, c]) => (
          <span key={l} style={{ display: "inline-flex", flexDirection: big ? "column" : "row", alignItems: big ? "flex-start" : "baseline", gap: big ? 2 : 5, fontSize: 12.5, color: T.muted }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 2, background: c }} />{l}</span>
            <b title={`PKR ${full(v)}`} style={{ color: l === "Over by" ? hueText(T, DATA.danger) : T.text, fontWeight: 650, fontSize: big ? 16 : 12.5, fontVariantNumeric: "tabular-nums" }}>{big ? P(v) : M(v)}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

/** On a project's page (PMO and Head PMO): what SAP says, and whether the released figure agrees. */
export function SapCard({ T, session, supa, code, released, onOpenCheck }) {
  const [s, setS] = useState(null), c = String(code || "").trim();
  useEffect(() => {
    let on = true; setS(null);
    if (c.length < 3) return undefined;
    const get = (q) => supa(`/rest/v1/${q}`, {}, session.access_token);
    Promise.all([get(`sap_projects?sap_id=eq.${encodeURIComponent(c)}&removed=is.false&select=${COLS}`), get("sap_syncs?select=captured_at,last_same_at&order=captured_at.desc&limit=1").catch(() => [])])
      .then(([r, y]) => { if (on) setS(r?.[0] ? { ...r[0], read_at: y?.[0]?.last_same_at || y?.[0]?.captured_at || r[0].seen_at } : null); }).catch(() => {});
    return () => { on = false; };
  }, [c]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!s) return null;
  const gap = releasedThisYear(s) - num(released), agrees = Math.abs(gap) < 1;
  return (
    <section data-sap-card="" aria-label="SAP figures" style={{ gridColumn: "1 / -1", minWidth: 0, background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.lg, boxShadow: T.shadow, padding: SP.lg }}>
      <div style={{ display: "flex", alignItems: "center", gap: "6px 12px", flexWrap: "wrap", marginBottom: 14 }}>
        <span style={{ fontSize: 15, fontWeight: 650, color: T.text }}>In SAP</span>
        <span style={{ fontSize: 12, color: T.muted }}>read {when(s.read_at)}</span>
        <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 13, color: agrees ? hueText(T, DATA.positive) : hueText(T, DATA.warning) }}>
          {agrees ? <><Check size={14} aria-hidden="true" />Released here matches SAP</> : <><span>SAP's released is PKR {full(Math.abs(gap))} {gap > 0 ? "higher" : "lower"} than here</span>
            {onOpenCheck && <Button T={T} size="sm" variant="ghost" onClick={onOpenCheck}>Open SAP check</Button>}</>}
        </span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "14px 32px" }}>
        <div style={{ flex: "0 1 auto", minWidth: 180 }}>
          <div style={{ fontSize: 13, color: T.muted }}>Released{num(s.prior_released) > 0 ? ", all years" : ""}</div>
          <div title={`PKR ${full(s.released)}`} style={{ ...TYPE.metric, color: T.text, margin: "2px 0 0" }}>{P(s.released)}</div>
          {num(s.prior_released) > 0 && <div style={{ fontSize: 12.5, color: T.muted, marginTop: 6, lineHeight: 1.5 }}>Includes PKR {full(s.prior_released)} released before FY 2026-27.</div>}
        </div>
        <div style={{ flex: "1 1 280px", minWidth: 0, paddingTop: 6 }}><Split T={T} s={s} big /></div>
      </div>
    </section>
  );
}

export function SapCheckPage({ T, session, supa, onOpenProject, onOpenPast, onOpenSap }) {
  const vp = useViewport(), compact = vp.isMobile, edit = canEditPmo(session);
  const [d, setD] = useState(null), [err, setErr] = useState(null), [ask, setAsk] = useState(null), [busy, setBusy] = useState(null);
  const [q, setQ] = useState(""), [where, setWhere] = useState("current"), [limit, setLimit] = useState(60), [showKept, setShowKept] = useState(false);
  const load = useCallback(async () => {
    const get = (p) => supa(`/rest/v1/${p}`, {}, session.access_token);
    try {
      const sap = []; for (let off = 0; ; off += PAGE) { const r = await get(`sap_projects?select=${COLS}&order=sap_id.asc&limit=${PAGE}&offset=${off}`); sap.push(...r); if (r.length < PAGE) break; }
      const [projects, past, syncs, changes] = await Promise.all([
        get("projects?select=id,code,name,portfolio,workflow_stage,amount_released,actual_cost,bac&order=code.asc"), get("past_projects?select=id,code,name,fiscal_year,status,released_amount&order=code.asc"),
        get("sap_syncs?select=*&order=captured_at.desc&limit=5"), get("sap_changes?select=id,sap_id,at,field,old,new&order=at.desc,id.desc&limit=60")]);
      setD({ sap, projects, past, syncs, changes }); setErr(null);
    } catch (e) { setErr(e?.message || "The SAP figures could not be loaded."); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  useFollow(async () => !busy && !ask && (!!err || (await lastReading(supa, session.access_token)) !== reading(d?.syncs[0])), load);

  const m = useMemo(() => {
    if (!d) return null;
    const all = placeAll(d), diffs = sapDifferences(d), names = new Map(all.map((s) => [s.sap_id, s]));
    return { all, names, open: diffs.filter((x) => !x.kept), kept: diffs.filter((x) => x.kept), current: all.filter((s) => s.project), over: all.filter((s) => s.over).sort((a, b) => a.available - b.available) };
  }, [d]);
  const rows = useMemo(() => {
    if (!m) return [];
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return m.all.filter((s) => (where === "all" || (where === "current" ? s.project : where === "past" ? s.past && !s.project : !s.project && !s.past)) && words.every((w) => `${s.sap_id} ${s.description} ${s.project?.name || ""} ${s.past?.name || ""} ${s.launch_year}`.toLowerCase().includes(w)))
      .sort((a, b) => num(b.released) - num(a.released));
  }, [m, q, where]);

  const open = (s) => (s.project ? onOpenProject?.(s.project.id) : s.past ? onOpenPast?.(s.past.id) : onOpenSap?.(s.sap_id));
  const table = (x) => (x.kind === "past" ? "past_projects" : "projects");
  const patch = async (path, body) => { const r = await supa(`/rest/v1/${path}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(body) }, session.access_token); if (!r?.length) throw new Error("Nothing was saved."); };
  const act = async (x, fn, done) => { setBusy(x.key); try { await fn(); toast(done); await load(); setAsk(null); } catch (e) { if (!e?.refusalShown) toast({ tone: "danger", title: "Not saved", message: e?.message || "Check the connection and try again." }); } setBusy(null); };
  // The portal's figure is checked again on the server: if someone changed it meanwhile, nothing is overwritten. No figure yet = 0.
  const take = (x) => act(x, () => patch(`${table(x)}?id=eq.${x.record.id}&${x.portal === 0 ? `or=(${x.column}.is.null,${x.column}.eq.0)` : `${x.column}=eq.${x.record[x.column]}`}`, { [x.column]: x.value }),
    { tone: "success", title: "SAP figure used", message: `${x.record.name}: ${FIELD[x.field].toLowerCase()} is now PKR ${full(x.value)}.` });
  const keep = (x, on) => act(x, () => { const kept = { ...(x.sap.kept || {}) }, k = `${x.kind}.${x.field}`; if (on) kept[k] = { sap: x.value, at: new Date().toISOString() }; else delete kept[k]; return patch(`sap_projects?sap_id=eq.${encodeURIComponent(x.sap.sap_id)}`, { kept }); },
    on ? { tone: "info", message: `Left as it is. It comes back if SAP's figure changes.` } : { tone: "info", message: "Back on the list." });

  const shell = (kids) => <div className="pmo-scroll" data-sap-scroll="" style={{ flex: 1, minHeight: 0, overflow: "auto", background: T.pageFill }}><div data-page="sap" style={{ position: "relative", zIndex: 1, padding: compact ? SP.md : SP.xl, display: "flex", flexDirection: "column", gap: compact ? SP.xl : 28 }}>{kids}</div></div>;
  if (err && !d) return shell(<EmptyState T={T} icon={Database} tone={T.warning} title="The SAP figures could not be loaded" message={err} action={<Button T={T} variant="ghost" icon={RefreshCw} onClick={load}>Try again</Button>} />);
  if (!m) return shell(<div className="pmo-skeleton" style={{ height: 220, borderRadius: R.xl, background: T.card2 }} />);
  const sync = d.syncs[0], readAt = sync?.last_same_at || sync?.captured_at;
  if (!sync) return shell(<EmptyState T={T} icon={Database} title="No SAP figures yet" message="Sign in to the PS Dashboard in the Chrome that has PMO Sync. The figures appear here within a minute, and every 30 minutes after that." />);

  const moved = d.changes.filter((c) => c.field === "new" || c.field === "gone" || num(c.old) !== num(c.new));
  const t = totals(m.current), n = m.open.length, checked = m.current.length + m.all.filter((s) => s.past && !s.project).length;
  const why = (x) => x.note === "ordered" ? `The portal holds spent and ordered together: PKR ${full(x.sap.commitment)} of it is still on order in SAP.`
    : x.note === "cumulative" ? "SAP's spent covers all years, not only FY 2026-27." : x.note === "earlier" ? `SAP's PKR ${full(x.sap.released)} less PKR ${full(x.sap.prior_released)} released in earlier years.` : null;
  const DiffRow = ({ x }) => (
    <li data-sap-diff={x.key} style={{ display: "grid", gridTemplateColumns: compact ? "1fr" : "minmax(0,1.5fr) minmax(0,1.25fr) auto", gap: compact ? 10 : SP.lg, alignItems: "center", padding: compact ? "14px 14px" : "14px 18px", borderTop: `1px solid ${T.border}` }}>
      <div style={{ minWidth: 0 }}>
        <NameCell T={T} name={x.record.name} code={x.sap.sap_id} onClick={() => open({ project: x.kind === "project" ? x.record : null, past: x.kind === "past" ? x.record : null })} />
        {why(x) && <div style={{ fontSize: 12.5, color: T.muted, lineHeight: 1.45, marginTop: 4 }}>{why(x)}</div>}
      </div>
      <div data-tour="sap-pair" style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flexWrap: "wrap" }}>
        {[["Portal", x.portal, T.textSoft], ["SAP", x.value, T.text]].map(([l, v, c], i) => <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>{i ? <ArrowRight size={14} aria-hidden="true" color={T.muted} /> : null}
          <span><span style={{ display: "block", fontSize: 12, color: T.muted }}>{l} {FIELD[x.field].toLowerCase()}</span><b style={{ fontSize: 15, fontWeight: 650, color: c, fontVariantNumeric: "tabular-nums" }}>{full(v)}</b></span></span>)}
        <span style={{ fontSize: 13, fontWeight: 600, fontVariantNumeric: "tabular-nums", color: hueText(T, x.diff > 0 ? DATA.positive : DATA.warning) }}>{x.diff > 0 ? "+" : "−"}{full(Math.abs(x.diff))}</span>
      </div>
      {edit && <div style={{ display: "flex", gap: 8, justifyContent: compact ? "flex-start" : "flex-end", flexWrap: "wrap" }}>
        {x.kept ? <Button T={T} size="sm" variant="ghost" disabled={busy === x.key} onClick={() => keep(x, false)}>Put back</Button> : <>
          <Button T={T} size="sm" variant="ghost" disabled={busy === x.key} onClick={() => keep(x, true)}>Leave as is</Button>
          <Button T={T} size="sm" variant="accent" tone={T.positive} disabled={busy === x.key} data-tour="sap-use" onClick={() => setAsk(x)}>Use SAP figure</Button></>}
      </div>}
    </li>
  );
  const list = (items) => <ul style={{ listStyle: "none", margin: 0, padding: 0, background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.lg, boxShadow: T.shadowSm, overflow: "hidden" }}>{items.map((x) => <DiffRow key={x.key} x={x} />)}</ul>;
  const placed = (s) => (s.project ? "FY 2026-27" : s.past ? `Past project · ${String(s.past.fiscal_year || "").replace(/^FY\s*/, "FY ")}` : `Not in the portal · FY ${s.launch_year}`);

  return shell(<>
    <PageHero T={T} kicker="SAP · PS Dashboard" icon={Database}
      title={<span data-tour="sap-count">{n ? `${n} figure${n === 1 ? "" : "s"} differ${n === 1 ? "s" : ""} between SAP and the portal` : "SAP and the portal agree"}</span>}
      sub={<>{`${checked} projects compared · PS read ${when(readAt)}`}{isLate(readAt) && <span data-sap-late="" style={{ display: "flex", alignItems: "flex-start", gap: 8, width: "fit-content", maxWidth: "100%", marginTop: 10, padding: "6px 12px", borderRadius: R.md, background: `${DATA.warning}2E`, border: `1px solid ${DATA.warning}80` }}>
        <TriangleAlert size={14} aria-hidden="true" style={{ flex: "none", marginTop: 3 }} />PS has not been read since then. Sign in to the PS Dashboard in the Chrome that has PMO Sync.</span>}</>}
      kpis={[["Released", t.released, "FY 2026-27 projects, all years", STEP.released], ["Spent", t.spent, "delivered or invoiced", SPENT], ["Ordered", t.ordered, "not delivered yet", ORDERED], ["Left", t.left, "released, not spent or ordered", LEFT]].map(([label, v, sub, color]) => ({ label, value: M(v), sub, color, "data-tour": `sap-${label.toLowerCase()}` }))} />

    <section>
      <SectionHead T={T} icon={ListChecks} title="To decide" insight={n ? "Nothing changes until you choose. Each choice is written to the Activity Log." : "Every released and spent figure matches SAP."}
        right={m.kept.length > 0 && <Button T={T} size="sm" variant="ghost" onClick={() => setShowKept(!showKept)}>{showKept ? "Hide" : "Show"} {m.kept.length} left as is</Button>} />
      {n > 0 && list(m.open)}
      {showKept && m.kept.length > 0 && <div style={{ marginTop: SP.md, opacity: 0.9 }}>{list(m.kept)}</div>}
    </section>

    {m.over.length > 0 && <section>
      <SectionHead T={T} icon={TrendingDown} color={DATA.danger} title="Spent and ordered more than released" insight={`${m.over.length} project${m.over.length === 1 ? "" : "s"}. PS shows ${m.over.length === 1 ? "it" : "these"} as 0 available.`} />
      <DataTable T={T} rows={m.over} rowKey={(s) => s.sap_id} rowProps={() => ({ "data-sap-over": "" })} onRowClick={(s) => open(s)} style={{ background: T.surface, border: `1px solid ${T.border}` }} cardTitle={(s) => s.description} cardCode={(s) => s.sap_id}
        columns={[{ key: "p", label: "Project", render: (s) => <NameCell T={T} name={s.project?.name || s.past?.name || s.description} code={s.sap_id} sub={placed(s)} /> },
          ...[["released", "Released"], ["expenditure", "Spent"], ["commitment", "Ordered"]].map(([k, l]) => ({ key: k, label: l, align: "right", nowrap: true, render: (s) => full(s[k]) })),
          { key: "o", label: "Over by", align: "right", nowrap: true, render: (s) => <b style={{ color: hueText(T, DATA.danger) }}>{full(-s.available)}</b> }]} />
    </section>}

    <section>
      <SectionHead T={T} icon={Activity} title="What moved in SAP" insight={moved.length ? "Since the first reading, newest first." : `First reading ${when(d.syncs.at(-1).captured_at)}. Changes appear here after the next sync.`} />
      {moved.length > 0 && <ul style={{ listStyle: "none", margin: 0, padding: 0, background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.lg }}>
        {moved.slice(0, 25).map((c, i) => { const s = m.names.get(c.sap_id), diff = num(c.new) - num(c.old); return (
          <li key={c.id} style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", alignItems: "baseline", padding: "10px 18px", borderTop: i ? `1px solid ${T.border}` : 0, fontSize: 13.5, color: T.textSoft }}>
            <span style={{ width: 52, color: T.muted, fontSize: 12.5 }}>{day(c.at)}</span>
            <span style={{ flex: "1 1 240px", minWidth: 0, color: T.text, fontWeight: 600 }}>{s?.project?.name || s?.past?.name || s?.description || c.sap_id}</span>
            <span style={{ fontVariantNumeric: "tabular-nums" }}>{c.field === "new" ? `New in SAP, released ${full(c.new)}` : c.field === "gone" ? "No longer in PS" : `${FIELD[c.field]} ${full(c.old)} → ${full(c.new)} (${diff > 0 ? "+" : "−"}${full(Math.abs(diff))})`}</span>
          </li>); })}
      </ul>}
    </section>

    <section>
      <SectionHead T={T} icon={Table2} title="All SAP projects" insight={`${full(rows.length)} shown · released PKR ${M(totals(rows).released)}`} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: SP.sm, marginBottom: SP.md, alignItems: "center" }}>
        <HeroSwitch T={T} onDark={false} size={compact ? "sm" : "md"} value={where} onChange={(v) => { setWhere(v); setLimit(60); }} items={[["current", "FY 2026-27"], ["past", compact ? "Past" : "Past projects"], ["none", compact ? "Others" : "Not in the portal"], ["all", "All"]]} />
        <Input T={T} icon={Search} value={q} onChange={(e) => { setQ(e.target.value); setLimit(60); }} onClear={() => setQ("")} placeholder="Search a name or SAP ID…" aria-label="Search SAP projects" style={{ flex: "1 1 220px", maxWidth: 420 }} />
      </div>
      <DataTable T={T} rows={rows.slice(0, limit)} rowKey={(s) => s.sap_id} rowProps={() => ({ "data-sap-row": "" })} onRowClick={(s) => open(s)} style={{ background: T.surface, border: `1px solid ${T.border}` }}
        empty={<EmptyState T={T} icon={Search} compact title="No SAP project matches" message="Try another word, or choose All." />}
        card={(s) => <div style={{ padding: 2 }}><NameCell T={T} name={s.project?.name || s.past?.name || s.description} code={s.sap_id} sub={placed(s)} /><div style={{ margin: "10px 0 6px", fontSize: 13, color: T.muted }}>Released <b style={{ color: T.text }}>{full(s.released)}</b></div><Split T={T} s={s} /></div>}
        columns={[{ key: "p", label: "Project", width: "38%", render: (s) => <NameCell T={T} name={s.project?.name || s.past?.name || s.description} code={s.sap_id} sub={placed(s)} /> },
          { key: "released", label: "Released", align: "right", width: 130, nowrap: true, render: (s) => full(s.released) },
          { key: "split", label: "Spent, ordered, left", render: (s) => <Split T={T} s={s} /> }]} />
      {rows.length > limit && <div style={{ marginTop: SP.md }}><Button T={T} variant="ghost" size="sm" onClick={() => setLimit(limit + 120)}>Show more ({rows.length - limit} left)</Button></div>}
    </section>

    {ask && <Dialog T={T} onClose={() => setAsk(null)} icon={Database} width={460} title={`Use SAP's ${FIELD[ask.field].toLowerCase()} figure?`} data-sap-ask=""
      footer={<><Button T={T} variant="ghost" onClick={() => setAsk(null)} disabled={!!busy}>Cancel</Button><Button T={T} variant="gold" onClick={() => take(ask)} loading={busy === ask.key}>Use PKR {full(ask.value)}</Button></>}>
      <div style={{ fontSize: 14, lineHeight: 1.6, color: T.textSoft }}>
        <b style={{ color: T.text }}>{ask.record.name}</b><br />{ask.kind === "past" ? "Past project: " : ""}{ask.field === "released" ? "Released" : "Actual cost"} changes from PKR {full(ask.portal)} to <b style={{ color: T.text }}>PKR {full(ask.value)}</b>.
        {why(ask) && <><br />{why(ask)}</>}
      </div>
    </Dialog>}
  </>);
}
