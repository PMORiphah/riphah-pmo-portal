// One SAP project of any year: its budget as a living picture, everything SAP holds and what moved there, and what the
// portal keeps under the same ID. Made to be stepped through with the arrow keys in front of an audience. Read only.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Copy, Database, LibraryBig } from "lucide-react";
import { DATA, FONT, R, SP } from "../theme";
import { PageHero, SectionHead, hueText, useHeroInk } from "../ds.jsx";
import { Button, Skeleton } from "../ui.jsx";
import { full, usage, yearLabel } from "./data.js";
import { HUE, TONE } from "./look.js";
import { otherName } from "./view.js";
import ProjectBudget from "./ProjectBudget.jsx";
import ProjectRecords, { Missing } from "./ProjectRecords.jsx";
import { day, hour, loadRecords, moves, neighbours, sapFields, signed } from "./records.js";

/** What the portal keeps, read a moment after the page is shown: stepping quickly through a list asks for nothing. What did not
 *  arrive is asked for again when the project is opened again, or on `again`. */
function useRecords(supa, token, row) {
  const seen = useRef(new Map()), [got, setGot] = useState(null), [ask, setAsk] = useState(0);
  useEffect(() => {
    const had = seen.current.get(row.id); if (had && !Object.keys(had.failed).length) { setGot(row.id); return undefined; }
    setGot(null);
    let gone = false; const t = setTimeout(() => loadRecords(supa, token, row).then((d) => { seen.current.set(row.id, d); if (!gone) setGot(row.id); }), seen.current.size ? 180 : 0);
    return () => { gone = true; clearTimeout(t); };
  }, [row.id, token, ask]); // eslint-disable-line react-hooks/exhaustive-deps
  return { data: got === row.id ? seen.current.get(row.id) : null, again: () => setAsk((n) => n + 1) };
}

function CopyId({ id }) {
  const ink = useHeroInk() || {}, [done, setDone] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(id); setDone(true); setTimeout(() => setDone(false), 1600); } catch { /* no clipboard here: the ID can still be selected */ } };
  return <button type="button" onClick={copy} className="pmo-focusable" data-all-copy="" aria-label={done ? "Copied" : `Copy the SAP ID ${id}`} style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "4px 10px", margin: "2px 0", borderRadius: R.sm, border: `1px solid ${ink.panelBorder || "rgba(255,255,255,.14)"}`, background: ink.panel || "rgba(255,255,255,.06)", color: ink.fg || "#fff", font: `600 13px/1.4 ${FONT.mono}`, cursor: "pointer", userSelect: "text" }}>{id}{done ? <Check size={13} /> : <Copy size={13} style={{ opacity: 0.75 }} />}</button>;
}
function Status({ row }) {
  const ink = useHeroInk() || {}; if (!row.status) return null;
  return <span data-all-status="" title={usage(row)} style={{ display: "inline-flex", alignItems: "center", gap: 9, padding: "7px 14px", borderRadius: R.pill, background: ink.panel || "rgba(255,255,255,.06)", border: `1px solid ${ink.panelBorder || "rgba(255,255,255,.16)"}`, color: ink.fg || "#fff", font: `600 13.5px/1.3 ${FONT.body}` }}><i aria-hidden="true" style={{ width: 10, height: 10, borderRadius: "50%", background: TONE[row.tone], boxShadow: `0 0 0 4px ${TONE[row.tone]}33` }} />{row.status}</span>;
}

function Stepper({ T, compact, near, onStep }) {
  if (near.at < 0 || near.of < 2) return null;
  const size = compact ? 44 : 36, arrow = (Icon, to, k, say) => <button type="button" className="pmo-focusable pmo-btn" data-all-step={k} disabled={!to} onClick={() => onStep(to.id)} aria-label={to ? `${say} project: ${to.name}` : `No ${say.toLowerCase()} project`} title={to ? `${to.name} (${k === "next" ? "right" : "left"} arrow key)` : undefined}
    style={{ width: size, height: size, borderRadius: R.pill, display: "inline-flex", alignItems: "center", justifyContent: "center", border: `1px solid ${T.borderStrong}`, background: T.surfaceRaised, color: T.text, cursor: to ? "pointer" : "default", opacity: to ? 1 : 0.35 }}><Icon size={18} /></button>;
  return <nav aria-label="Projects in this list" style={{ display: "inline-flex", alignItems: "center", gap: compact ? 6 : 10 }}>{arrow(ChevronLeft, near.prev, "prev", "Previous")}
    <span aria-live="polite" style={{ font: `600 13.5px/1.3 ${FONT.body}`, color: T.textSoft || T.text, fontVariantNumeric: "tabular-nums", minWidth: compact ? 76 : 88, textAlign: "center" }}>{(near.at + 1).toLocaleString("en")} of {near.of.toLocaleString("en")}</span>{arrow(ChevronRight, near.next, "next", "Next")}</nav>;
}

const Head = ({ T, children }) => <h3 style={{ margin: 0, paddingBottom: 9, borderBottom: `1px solid ${T.borderStrong}`, font: `600 15px/1.4 ${FONT.body}`, color: T.text }}>{children}</h3>;

/** One field: the plain word, SAP's own word small beside it, the value. A long text goes under its word. */
function Field({ T, f }) {
  const long = String(f.v).length > 24, value = <span style={{ font: `600 ${f.mono ? 13 : 14.5}px/1.45 ${f.mono ? FONT.mono : FONT.body}`, color: f.bad ? hueText(T, DATA.danger) : T.text, fontVariantNumeric: "tabular-nums", ...(long ? { overflowWrap: "anywhere" } : { whiteSpace: "nowrap" }) }}>{f.v}</span>;
  return <div data-all-field={f.sap} style={{ display: "flex", flexWrap: long || f.note ? "wrap" : "nowrap", justifyContent: "space-between", alignItems: "baseline", gap: `0 ${SP.md}px`, padding: "8px 0", borderBottom: `1px solid ${T.border}` }}>
    <dt style={{ minWidth: 0, font: `500 14px/1.45 ${FONT.body}`, color: T.textSoft || T.text }}><span style={{ whiteSpace: "nowrap", marginRight: 8 }}>{f.k}</span>{f.sap.toLowerCase() !== f.k.toLowerCase() && <span style={{ whiteSpace: "nowrap", font: `500 11px/1.4 ${FONT.mono}`, color: T.muted }}>{f.sap}</span>}</dt>
    <dd style={{ margin: 0, flex: long ? "1 0 100%" : "none", textAlign: long ? "left" : "right" }}>{value}</dd>
    {f.note && <dd style={{ margin: 0, flex: "1 0 100%", textAlign: "right", font: `500 12.5px/1.45 ${FONT.body}`, color: T.muted }}>{f.note}</dd>}
  </div>;
}

/** What moved in SAP, newest first, the first reading at the end. */
function Moves({ T, list }) {
  const [all, setAll] = useState(false), show = all ? list : list.slice(0, 4), text = (e) => ({ new: `New in SAP, released ${full(e.released)}`, gone: "No longer in SAP", same: "Read again, nothing has moved", first: "First read from SAP" })[e.kind];
  return <><ol style={{ listStyle: "none", margin: 0, padding: `${SP.md}px 0 0` }}>{show.map((e, i) => { const last = i === show.length - 1, c = e.lines[0] ? HUE[e.lines[0].field] : e.kind === "gone" ? DATA.danger : T.borderStrong;
    return <li key={e.at + i} data-all-move={e.kind} style={{ position: "relative", padding: `0 0 ${last ? 0 : SP.lg}px 25px` }}>
      {!last && <i aria-hidden="true" style={{ position: "absolute", left: 5, top: 18, bottom: -2, width: 2, borderRadius: 2, background: T.border }} />}
      <i aria-hidden="true" style={{ position: "absolute", left: 0, top: 4, width: 12, height: 12, borderRadius: "50%", background: c }} />
      <div style={{ font: `500 12.5px/1.6 ${FONT.body}`, color: T.muted }}>{day(e.at)}, {hour(e.at)}</div>
      {e.lines.length ? e.lines.map((l) => <div key={l.field} style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "0 10px", fontVariantNumeric: "tabular-nums" }}>
        <b style={{ font: `600 14.5px/1.5 ${FONT.body}`, color: T.text }}>{l.word} <span style={{ color: hueText(T, HUE[l.field]) }}>{signed(l.by)}</span></b><span style={{ font: `500 12.5px/1.5 ${FONT.body}`, color: T.muted }}>{full(l.from)} → {full(l.to)}</span></div>)
        : <div style={{ font: `600 14.5px/1.5 ${FONT.body}`, color: T.text }}>{text(e)}</div>}
    </li>; })}</ol>
    {list.length > 4 && <Button T={T} variant="ghost" size="sm" onClick={() => setAll(!all)} style={{ marginTop: SP.md }}>{all ? "Show fewer" : `Show all ${list.length}`}</Button>}</>;
}

function Sap({ T, compact, row, changes, missing, onAgain }) {
  const { budget, about } = useMemo(() => sapFields(row), [row]), list = useMemo(() => (changes ? moves(changes, row) : null), [changes, row]);
  return (
    <section data-all-sap="" style={{ borderRadius: R.xl, border: `1px solid ${T.border}`, background: T.surface, boxShadow: T.shadow, padding: compact ? SP.lg : `${SP.lg + 2}px ${SP.xl}px ${SP.xl}px`, minWidth: 0 }}>
      <SectionHead T={T} icon={Database} title="Everything SAP holds" insight="SAP's own word for each line is beside it" />
      <div style={{ display: "grid", gridTemplateColumns: compact ? "minmax(0, 1fr)" : "repeat(auto-fit, minmax(296px, 1fr))", gap: compact ? SP.xl : `${SP.xl}px ${SP.xxl + 6}px` }}>
        <div><Head T={T}>Budget</Head><dl style={{ margin: 0 }}>{budget.map((f) => <Field key={f.sap} T={T} f={f} />)}</dl></div>
        <div><Head T={T}>About the project</Head><dl style={{ margin: 0 }}>{about.map((f) => <Field key={f.sap} T={T} f={f} />)}</dl></div>
        <div data-all-moves=""><Head T={T}>What moved in SAP</Head>{missing ? <Missing T={T} onAgain={onAgain} /> : list ? <Moves key={row.id} T={T} list={list} /> : <div style={{ display: "flex", flexDirection: "column", gap: SP.md, paddingTop: SP.md }}><Skeleton T={T} h={36} /><Skeleton T={T} h={36} w="80%" /></div>}</div>
      </div>
    </section>
  );
}

export function ProjectPage({ T, session, supa, compact, row, list, sync, onBack, onStep, onOpenProject, onOpenPast }) {
  const root = useRef(null), near = useMemo(() => neighbours(list, row.id), [list, row.id]), { data, again } = useRecords(supa, session.access_token, row), other = otherName(row);
  // stepped on from the foot of the last project: start at its name
  useLayoutEffect(() => { const s = root.current; if (s && s.scrollTop > 90) s.scrollTop = 0; }, [row.id]);
  // the keyboard goes along: it starts at the way back, a moment later, or the Enter that opened the project would press it too
  useEffect(() => { const f = requestAnimationFrame(() => root.current?.querySelector("[data-all-back]").focus({ preventScroll: true })); return () => cancelAnimationFrame(f); }, []);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !e.defaultPrevented && !e.target?.closest?.("input, textarea, select") && !document.querySelector("[role=dialog], [role=listbox], [role=menu]")) return onBack();
      const to = e.key === "ArrowRight" ? near.next : e.key === "ArrowLeft" ? near.prev : null; if (!to || e.repeat || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.target?.closest?.("input, textarea, select, [contenteditable=true], [role=dialog], [role=tablist], [role=slider]") || document.querySelector("[role=dialog][aria-modal=true]")) return;
      e.preventDefault(); onStep(to.id);
    };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [near, onStep, onBack]);

  return (
    <div ref={root} className="pmo-scroll" data-project-scroll="" style={{ flex: 1, minHeight: 0, overflowX: "hidden", overflowY: "auto", background: T.pageFill }}>
    <div data-page="allprojects" data-tour="all-project" data-all-project={row.id} style={{ position: "relative", zIndex: 1, padding: compact ? SP.md : `${SP.md}px ${SP.xl}px ${SP.xl}px`, display: "flex", flexDirection: "column", gap: compact ? SP.md : SP.lg, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: SP.md, minHeight: compact ? 44 : 36 }}>
        <button type="button" data-all-back="" onClick={onBack} className="pmo-focusable pmo-btn" style={{ display: "inline-flex", alignItems: "center", gap: 7, minHeight: compact ? 44 : 36, padding: "0 6px 0 0", background: "none", border: 0, cursor: "pointer", color: T.textSoft || T.text, font: `600 13.5px/1.3 ${FONT.body}` }}><ArrowLeft size={16} />All Projects</button>
        <Stepper T={T} compact={compact} near={near} onStep={onStep} />
      </div>
      <PageHero T={T} compact={compact} data-all-hero="" icon={LibraryBig} kicker={[yearLabel(row.year), row.org, row.site || row.centreName || "Site not known"].filter(Boolean).join(" · ")} title={<span style={{ display: "block", fontSize: row.name.length > 150 ? (compact ? 16 : 20) : row.name.length > 90 ? (compact ? 18 : 24) : undefined, lineHeight: row.name.length > 90 ? 1.28 : undefined, textWrap: "balance" }}>{row.name}</span>} actions={<Status row={row} />}
        sub={<span style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 12px" }}><CopyId id={row.id} />{other && <span style={{ overflowWrap: "anywhere" }}>In SAP: {other}</span>}</span>} />
      <ProjectBudget T={T} row={row} compact={compact} sync={sync} />
      <Sap T={T} compact={compact} row={row} changes={data?.changes} missing={data?.failed.changes} onAgain={again} />
      <ProjectRecords key={row.id} T={T} compact={compact} row={row} data={data} onAgain={again} onOpenProject={onOpenProject} onOpenPast={onOpenPast} />
    </div></div>
  );
}
