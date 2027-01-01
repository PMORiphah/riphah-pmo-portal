// Super AI round 2 (22 Dec 2026): Claude's reading of each E-PDD attachment (table epdd_file_readings, one row per
// epdd_files row, filled by ai-jobs round 2). Shown in PMO Review → a PDD → Files (an expandable reading under each
// file, plus "N of M attachments read by AI") and on the Review tab ("What the attachments say", one line per file).
// Guidance only. The PMO can Confirm (confirmed = true); Head PMO and PMO Review workers only read (RLS lets them read).
import { useState, useEffect } from "react";
import { ChevronDown, FileSearch, AlertTriangle, ArrowRight } from "lucide-react";
import { TYPE, SP, R } from "../theme.js";
import { toast } from "../ds.jsx";
import { AiBadge, AiStatePill, AiCard, SourceChip, aiTokens } from "../aikit.jsx";

const isLight = (T) => T && T.mode === "light";
const firstSentence = (t) => { const s = String(t || "").trim(); const m = s.match(/^.{20,}?[.!?](\s|$)/); return m ? m[0].trim() : s; };
const DOC_LABEL = { pdd: "PDD", pcr: "PCR", pcd: "PCD", boq: "BOQ", comparative_statement: "Comparative statement" };
export const docTypeLabel = (t) => DOC_LABEL[t] || (t ? String(t).replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) : "");
export const READING_COLS = "id,epdd_file_id,pdd_id,file_name,category,doc_type,title,summary,facts,pages,status,error,model,confirmed,created_at";

function TypeChip({ T, type }) {
  if (!type) return null;
  const a = aiTokens(T);
  return <span style={{ ...TYPE.caption, fontWeight:600, color:a.indigoInk, padding:"1px 8px", borderRadius:R.pill, whiteSpace:"nowrap",
    background:`${a.indigo}${isLight(T) ? "12" : "1F"}`, border:`1px solid ${a.indigo}40` }}>{docTypeLabel(type)}</span>;
}

/** "N of M attachments read by AI" with a thin gold→indigo meter. `readable` = the stored files the reader looks at. */
export function FileReadingsStrip({ T, readings, readable, style }) {
  if (!readings || !readable) return null;
  const a = aiTokens(T);
  const ids = new Set(readable.map(f => String(f.id)));
  const mine = [...readings.values()].filter(r => ids.has(String(r.epdd_file_id)));
  const read = mine.filter(r => r.status === "read").length;
  const notRead = mine.length - read;
  const checked = mine.filter(r => r.status === "read" && r.confirmed).length;
  const M = readable.length;
  if (!M) return null;
  const pct = Math.round((read / M) * 100);
  return (
    <div data-ai-file-strip="" style={{ display:"flex", alignItems:"center", gap:SP.sm, flexWrap:"wrap", padding:"8px 12px", borderRadius:R.md,
      background:`${a.indigo}${isLight(T) ? "0A" : "12"}`, border:`1px solid ${a.indigo}${isLight(T) ? "2E" : "33"}`, minWidth:0, ...style }}>
      <AiBadge T={T} live={false} />
      <span style={{ ...TYPE.bodySm, fontWeight:600, color:T.text }}>{read} of {M} attachment{M === 1 ? "" : "s"} read by AI</span>
      <span aria-hidden="true" style={{ flex:"1 1 80px", maxWidth:160, minWidth:60, height:4, borderRadius:R.pill, background:T.border, overflow:"hidden" }}>
        <span style={{ display:"block", height:"100%", width:`${pct}%`, borderRadius:R.pill, background:`linear-gradient(90deg, ${a.gold}, ${a.indigo})` }} />
      </span>
      <span style={{ ...TYPE.caption, color:T.muted }}>
        {[checked ? `${checked} confirmed by the PMO` : null, notRead ? `${notRead} could not be read` : null].filter(Boolean).join(" · ") || (read ? "not yet confirmed" : "")}
      </span>
    </div>
  );
}

/** One file's reading under its row on the Files tab: a summary line that opens into the full AiCard. */
export function FileReading({ T, session, supa, reading:r0, canConfirm, onOpenFile, onSaved, defaultOpen = false, isCompact }) {
  const [open, setOpen] = useState(defaultOpen);
  const [r, setR] = useState(r0);
  const [busy, setBusy] = useState(false);
  const [all, setAll] = useState(false);
  useEffect(() => { setR(r0); }, [r0]);
  useEffect(() => { if (defaultOpen) setOpen(true); }, [defaultOpen]);
  if (!r) return null;
  const a = aiTokens(T);
  const failed = r.status !== "read";
  const save = async (confirmed) => {
    setBusy(true);
    try {
      await supa(`/rest/v1/epdd_file_readings?id=eq.${r.id}`, { method:"PATCH", headers:{ Prefer:"return=minimal" }, body: JSON.stringify({ confirmed }) }, session.access_token);
      const next = { ...r, confirmed };
      setR(next); onSaved?.(next);
      if (confirmed) toast({ tone:"success", title:"Reading confirmed", message:`${r.title || r.file_name} is marked as checked by the PMO.`, undo: () => save(false) });
    } catch (e) { toast({ tone:"warning", title:"Not saved", message: e.message }); }
    setBusy(false);
  };
  const facts = Array.isArray(r.facts) ? r.facts.filter(f => f && (f.label || f.value)) : [];
  const shown = all ? facts : facts.slice(0, 8);
  return (
    <div data-ai-epdd-reading={r.id} style={{ flex:"1 1 100%", minWidth:0 }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="pmo-focusable"
        style={{ display:"flex", alignItems:"center", gap:8, width:"100%", minWidth:0, textAlign:"left", cursor:"pointer",
          padding:"6px 10px", borderRadius:R.md, font:"inherit", color:T.text,
          background:`${a.indigo}${isLight(T) ? "0A" : "12"}`, border:`1px solid ${a.indigo}${isLight(T) ? "2E" : "33"}` }}>
        <AiBadge T={T} live={false} />
        {!failed && <TypeChip T={T} type={r.doc_type} />}
        <span style={{ flex:1, minWidth:0, ...TYPE.caption, fontSize:12, color: failed ? T.muted : T.textSoft || T.text,
          overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
          {failed ? (r.status === "skipped" ? "Not read by the assistant" : "The assistant could not read this file")
            : (r.title ? `${r.title}: ` : "") + firstSentence(r.summary)}</span>
        {!isCompact && !failed && <AiStatePill T={T} state={r.confirmed ? "checked" : "unchecked"} />}
        <ChevronDown size={14} color={T.muted} aria-hidden="true" style={{ flexShrink:0, transform: open ? "rotate(180deg)" : "none", transition:"transform .2s" }} />
      </button>
      {open && (failed ? (
        <div style={{ marginTop:8, display:"flex", alignItems:"center", gap:8, ...TYPE.caption, color:T.muted, padding:"6px 10px" }}>
          <AlertTriangle size={13} aria-hidden="true" style={{ flexShrink:0 }} />
          <span style={{ overflowWrap:"anywhere" }}>{r.error ? `Not read: ${r.error.replace(/\.$/, "")}.` : "Not read."} Open the file from the row above.</span>
        </div>
      ) : (
        <div style={{ marginTop:8 }}>
          <AiCard T={T} compact kicker="Attachment reading" title={r.title || r.file_name} data-ai-epdd-card="" icon={FileSearch}
            state={r.confirmed ? "checked" : "unchecked"} headerRight={<TypeChip T={T} type={r.doc_type} />}
            model={r.model} at={r.created_at} canConfirm={canConfirm} busy={busy}
            onConfirm={() => save(true)} onUnconfirm={() => save(false)}
            footerNote={r.pages ? `${r.pages} page${r.pages === 1 ? "" : "s"}` : undefined}>
            {r.summary && <p style={{ margin:0, ...TYPE.bodySm, lineHeight:1.6, color:T.textSoft || T.text }}>{r.summary}</p>}
            {facts.length > 0 && <dl style={{ margin:`${SP.md}px 0 0`, display:"grid", gridTemplateColumns: isCompact ? "1fr" : "minmax(120px, 34%) minmax(0, 1fr) auto",
              columnGap:SP.md, rowGap: isCompact ? 2 : 6, alignItems:"baseline" }}>
              {shown.map((f, i) => [
                <dt key={"l" + i} style={{ ...TYPE.caption, color:T.muted, marginTop: isCompact && i ? 6 : 0 }}>{f.label}</dt>,
                <dd key={"v" + i} style={{ margin:0, ...TYPE.bodySm, fontWeight:600, color:T.text, overflowWrap:"anywhere" }}>{String(f.value ?? "—")}</dd>,
                <dd key={"p" + i} style={{ margin:0 }}>{f.page != null && f.page !== "" &&
                  <SourceChip T={T} name={isCompact ? "Open" : "Open file"} page={f.page} max={80} onClick={onOpenFile ? () => onOpenFile(f.page) : undefined} />}</dd>,
              ])}
            </dl>}
            {facts.length > 8 && <button type="button" onClick={() => setAll(v => !v)} className="pmo-focusable"
              style={{ marginTop:SP.sm, background:"none", border:0, padding:0, cursor:"pointer", ...TYPE.caption, fontWeight:700, color:a.indigoInk }}>
              {all ? "Show fewer facts" : `Show all ${facts.length} facts`}</button>}
          </AiCard>
        </div>
      ))}
    </div>
  );
}

/** Review tab: one line per read attachment (title + first sentence). Clicking a line opens it on the Files tab. */
export function AttachmentsSay({ T, readings, readable, onOpen, isCompact }) {
  if (!readings || !readable) return null;
  const a = aiTokens(T);
  const list = readable.map(f => readings.get(String(f.id))).filter(r => r && r.status === "read");
  if (!list.length) return null;
  return (
    <AiCard T={T} compact={isCompact} kicker="What the attachments say" title={`${list.length} attachment${list.length === 1 ? "" : "s"} read by the assistant`}
      icon={FileSearch} data-ai-attachments-say="" state={list.every(r => r.confirmed) ? "checked" : "unchecked"}
      stateLabel={list.every(r => r.confirmed) ? "Confirmed by PMO" : `${list.filter(r => r.confirmed).length} of ${list.length} confirmed`}
      footerNote="Guidance only: the result above is set by the code checks. Open a line for the facts and page numbers.">
      <FileReadingsStrip T={T} readings={readings} readable={readable} style={{ marginBottom:SP.sm }} />
      <ul style={{ listStyle:"none", margin:0, padding:0, display:"flex", flexDirection:"column", gap:6 }}>
        {list.map(r => (
          <li key={r.id} style={{ minWidth:0 }}>
            <button type="button" onClick={() => onOpen?.(r)} className="pmo-focusable ai-src" data-ai-attachment-line={r.epdd_file_id}
              style={{ display:"flex", alignItems:"flex-start", gap:10, width:"100%", minWidth:0, textAlign:"left", cursor:"pointer", font:"inherit",
                padding:"8px 11px", borderRadius:R.md, background:T.surfaceRaised, border:`1px solid ${T.border}`, borderLeft:`3px solid ${r.confirmed ? T.positive : a.indigo}`, color:T.text }}>
              <span style={{ flex:1, minWidth:0 }}>
                <span style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
                  <TypeChip T={T} type={r.doc_type} />
                  <span style={{ ...TYPE.bodySm, fontWeight:650, color:T.text, overflowWrap:"anywhere" }}>{r.title || r.file_name}</span>
                </span>
                <span style={{ display:"block", marginTop:3, ...TYPE.caption, color:T.muted, overflowWrap:"anywhere" }}>{firstSentence(r.summary)}</span>
              </span>
              <ArrowRight size={14} color={T.muted} aria-hidden="true" style={{ flexShrink:0, marginTop:3 }} />
            </button>
          </li>
        ))}
      </ul>
    </AiCard>
  );
}

export default FileReading;
