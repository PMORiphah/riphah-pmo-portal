// ─────────────────────────────────────────────────────────────────────────────
//  Super AI on the project page and its media (preview only, under AI_ON).
//  Loaded lazily by App.jsx / PhotoWall.jsx / PastProjects.jsx, so none of this
//  reaches the production bundle. Contract: docs/plans/super-ai.md.
//
//  Surfaces:
//   ProjectBriefCard   AI brief at the top of Overview (current or past project)
//   RiskSuggestions    open ai_suggestions kind 'risk' on the Risks tab (PMO accepts)
//   DocAiStrip         "N of M documents read by AI" on the Documents tab
//   DocAiReading       one file's reading, expandable under its row (PMO confirms)
//   MediaAiCaption     a photo's AI caption (Site Visit stage, lightboxes)
//   GalleryAiTags      AI tag chips that filter the Gallery
//   CatchUpButton      "Catch me up" (all roles that can open the project)
//
//  Rules: every AI text is labelled (AiBadge / AiStatePill) until the PMO
//  confirms; figures are quoted from stored readings, nothing is computed here;
//  only canEditPmo(session) gets Confirm / Accept / Refresh; the Simulation
//  (window.__PMO_SIM__) gets nothing and makes no requests.
// ─────────────────────────────────────────────────────────────────────────────
import { useState, useEffect, useRef, useCallback } from "react";
import { Sparkles, FileText, Camera, ShieldAlert, ChevronDown, RefreshCw, ArrowRight, Tag, AlertTriangle,
  Hash, FolderOpen, History, X } from "lucide-react";
import { TYPE, SP, R, FONT } from "../theme.js";
import { Button } from "../ui.jsx";
import { Dialog, toast } from "../ds.jsx";
import { AiBadge, AiStatePill, AiCard, SourceChip, AiThinking, AiSuggestion, BriefCard, AiEmpty,
  aiTokens, aiStamp, fmtAiMs } from "../aikit.jsx";
import { aiCall } from "../aiApi.js";
import { canEditPmo } from "../headView.js";
import { fileLink } from "../fileLinks.js";
import { storageUrl } from "../storageUrl.js";
import { brandSerif } from "../brandSerif.js";

export const aiSkip = () => typeof window !== "undefined" && !!window.__PMO_SIM__;
const isLight = (T) => T && T.mode === "light";
const tok = (s) => s?.access_token;
const nowIso = () => new Date().toISOString();
const todayPkt = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
const enc = (p) => String(p).split("/").map(encodeURIComponent).join("/");
const firstSentence = (t) => { const s = String(t || "").trim(); const m = s.match(/^.{20,}?[.!?](\s|$)/); return m ? m[0].trim() : s; };
const DOC_KINDS = ["doc", "document", "attachment", "file", "pdf"];

// ─── Small shared pieces ─────────────────────────────────────────────────────
// Calm failure line: a plain sentence and Try again; the technical reason only as a tooltip.
function AiError({ T, message, detail, onRetry, compact }) {
  return (
    <div role="alert" data-ai-error="" title={detail || undefined} style={{ display:"flex", alignItems:"center", gap:SP.sm, flexWrap:"wrap",
      padding: compact ? "8px 12px" : "12px 14px", borderRadius:R.md, background:T.surfaceRaised,
      border:`1px dashed ${T.borderStrong || T.border}` }}>
      <AlertTriangle size={14} color={T.textOf ? T.textOf(T.warning) : T.warning} aria-hidden="true" style={{ flexShrink:0 }} />
      <span style={{ ...TYPE.bodySm, color:T.textSoft || T.text, flex:"1 1 200px", minWidth:0 }}>
        {message || "The assistant could not answer right now."}</span>
      {onRetry && <Button T={T} size="sm" variant="ghost" icon={RefreshCw} onClick={onRetry} data-ai-retry="">Try again</Button>}
    </div>
  );
}

// Opens a project document in a new tab like the Documents tab does: the tab first (iOS blocks window.open
// after an await), then R2, else a Supabase signed link. A PDF opens at the cited page.
export async function openAttachment(supa, session, attachmentId, page) {
  const w = window.open("", "_blank");
  try {
    const rows = await supa(`/rest/v1/project_attachments?id=eq.${attachmentId}&select=file_path,file_name`, {}, tok(session));
    const att = Array.isArray(rows) ? rows[0] : null;
    if (!att) throw new Error("This file is no longer in Documents.");
    let url = await fileLink("project-attachments", att.file_path, tok(session));
    if (!url) {
      const res = await supa(`/storage/v1/object/sign/project-attachments/${enc(att.file_path)}`,
        { method:"POST", body: JSON.stringify({ expiresIn:60 }) }, tok(session));
      if (!res?.signedURL) throw new Error("Could not generate a link for this file");
      url = storageUrl(res.signedURL);
    }
    if (page && /^\d+$/.test(String(page)) && /\.pdf$/i.test(att.file_name || "")) url += `#page=${page}`;
    if (w) { w.opener = null; w.location.href = url; } else window.open(url, "_blank");
  } catch (e) {
    if (w) w.close();
    toast({ tone:"warning", title:"Could not open the file", message: e.message || "Try again from the Documents tab." });
  }
}

// A source from a brief / catch-up / suggestion → SourceChip props. Documents open the file;
// photos and risks open their tab; anything else is a plain label.
export function sourceChip(s, ctx = {}) {
  if (!s) return null;
  if (typeof s === "string") return { name: s };
  const kind = String(s.kind || s.type || "").toLowerCase();
  const name = s.label || s.name || s.file_name || s.title || (kind ? kind[0].toUpperCase() + kind.slice(1) : "Source");
  const page = s.page ?? undefined;
  const att = s.attachment_id || (DOC_KINDS.includes(kind) ? s.id : null);
  if (att && kind !== "photo" && ctx.onOpenDoc) return { name, page, icon:FileText, onClick: () => ctx.onOpenDoc(att, page) };
  if ((kind === "photo" || kind === "media") && ctx.onOpenTab) return { name, page, icon:Camera, onClick: () => ctx.onOpenTab("sitevisit") };
  if (kind === "risk" && ctx.onOpenTab) return { name, page, icon:ShieldAlert, onClick: () => ctx.onOpenTab("risks") };
  return { name, page, icon: kind === "figure" ? Hash : kind === "project" || kind === "past_project" ? FolderOpen : kind === "photo" ? Camera : FileText };
}
const chips = (list, ctx) => (Array.isArray(list) ? list : list ? [list] : []).map(s => sourceChip(s, ctx)).filter(Boolean);

// ─── 1. Brief card ───────────────────────────────────────────────────────────
const briefCache = new Map();   // key → row | null

export function ProjectBriefCard({ T, session, supa, projectId, pastProjectId, onOpenTab, compact, title = "Where this project stands" }) {
  const key = projectId ? `p:${projectId}` : `pp:${pastProjectId}`;
  const [brief, setBrief] = useState(() => briefCache.has(key) ? briefCache.get(key) : undefined);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(null);       // epoch ms while the PMO refreshes
  const [riskN, setRiskN] = useState(0);
  const ctl = useRef(null);
  const canRefresh = canEditPmo(session);
  const filter = projectId ? `project_id=eq.${projectId}` : `past_project_id=eq.${pastProjectId}`;

  const load = useCallback(async () => {
    setErr(null);
    try {
      const rows = await supa(`/rest/v1/project_briefs?${filter}&select=*&order=created_at.desc&limit=1`, {}, tok(session));
      const b = Array.isArray(rows) && rows.length ? rows[0] : null;
      briefCache.set(key, b); setBrief(b);
    } catch (e) { setErr(e.message || "The brief could not load."); }
  }, [key]);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (aiSkip()) return;
    let on = true;
    if (!briefCache.has(key)) load(); else setBrief(briefCache.get(key));
    // Open risk suggestions (PMO / Head PMO by RLS): a count chip that opens the Risks tab.
    if (projectId && onOpenTab)
      supa(`/rest/v1/ai_suggestions?kind=eq.risk&status=eq.open&project_id=eq.${projectId}&select=id`, {}, tok(session))
        .then(r => { if (on) setRiskN(Array.isArray(r) ? r.length : 0); }).catch(() => {});
    return () => { on = false; ctl.current?.abort(); };
  }, [key]);   // eslint-disable-line react-hooks/exhaustive-deps

  if (aiSkip()) return null;

  const refresh = async () => {
    const c = new AbortController(); ctl.current = c;
    setBusy(Date.now()); setErr(null);
    try {
      const j = await aiCall(supa, tok(session), "brief", projectId ? { project_id: projectId } : { past_project_id: pastProjectId }, { signal: c.signal });
      if (j.brief && typeof j.brief === "object" && j.brief.situation !== undefined) {
        const b = { ...j.brief, model: j.brief.model || j.model, ms: j.ms };
        briefCache.set(key, b); setBrief(b);
      } else await load();
      toast({ tone:"gold", title:"Brief refreshed", message:"Read it through before you rely on it: it is not checked yet." });
    } catch (e) {
      if (e.name !== "AbortError") setErr(e.message || "The brief could not be written.");
    }
    setBusy(null);
  };

  const cancel = () => { ctl.current?.abort(); setBusy(null); };
  if (busy && !brief) return <AiThinking T={T} label="Writing the brief" startedAt={busy} lines={4} data-ai-brief-loading="" onCancel={cancel} />;
  if (brief === undefined && !err) return <AiThinking T={T} label="Loading the AI brief" lines={3} compact data-ai-brief-loading="" />;
  if (err && !brief) return <AiError T={T} message="The AI brief could not load right now." detail={err} onRetry={brief === undefined ? load : refresh} />;
  if (!brief) return (
    <div data-ai-brief-empty="" style={{ background:T.surface, border:`1px dashed ${T.borderStrong || T.border}`, borderRadius:R.lg }}>
      <AiEmpty T={T} compact title="No AI brief yet"
        message={canRefresh ? "The assistant reads this project's figures, documents, photos and updates and writes where it stands, what needs attention and what to ask."
          : "The PMO has not generated a brief for this project yet."}
        action={canRefresh && <Button T={T} size="sm" variant="gold" icon={Sparkles} onClick={refresh}>Write the brief</Button>} />
    </div>
  );

  const ctx = { onOpenDoc: (id, page) => openAttachment(supa, session, id, page), onOpenTab };
  const attention = (Array.isArray(brief.attention) ? brief.attention : []).map(a => typeof a === "string" ? { text:a } : a).filter(a => a && a.text)
    .map(a => ({ text: a.text, meta: a.why, source: sourceChip(a.source, ctx) || undefined }));
  const questions = (Array.isArray(brief.questions) ? brief.questions : []).map(q => typeof q === "string" ? q : q?.text).filter(Boolean);
  const sources = chips(brief.sources, ctx);
  const riskChip = riskN > 0 && onOpenTab ? (
    <button type="button" data-ai-risk-chip="" onClick={() => onOpenTab("risks")} className="pmo-focusable ai-src"
      title="Open the Risks tab to accept or dismiss them"
      style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"3px 10px", borderRadius:R.pill, cursor:"pointer",
        font:`600 11.5px/1.4 ${FONT.body}`, color: T.textOf ? T.textOf(T.danger) : T.danger,
        background:`${T.danger}${isLight(T) ? "10" : "1A"}`, border:`1px solid ${T.danger}${isLight(T) ? "40" : "4D"}` }}>
      <ShieldAlert size={12} aria-hidden="true" />{riskN} suggested risk{riskN === 1 ? "" : "s"}<ArrowRight size={11} aria-hidden="true" />
    </button>) : null;

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:SP.sm, minWidth:0 }}>
      {err && <AiError T={T} compact message="A fresh brief could not be written right now; the one below is still the latest." detail={err} onRetry={refresh} />}
      {/* While a fresh brief is written the old one stays in place, dimmed, under a thinking strip. */}
      {busy && <AiThinking T={T} label="Writing a fresh brief" startedAt={busy} lines={1} compact onCancel={cancel} data-ai-brief-loading="" />}
      <div style={{ opacity: busy ? 0.5 : 1, transition:"opacity .3s", minWidth:0 }}>
      <BriefCard T={T} kicker={pastProjectId ? "Past project brief" : "Project brief"} title={title} data-ai-project-brief=""
        situation={brief.situation} attention={attention} questions={questions}
        questionsLabel="Questions to ask" sources={sources.length ? sources : undefined}
        state={busy ? "working" : brief.confirmed ? "checked" : "unchecked"} compact={compact}
        model={brief.model} ms={brief.ms} footerNote={brief.created_at ? `Generated ${aiStamp(brief.created_at)}` : undefined}
        headerRight={riskChip}
        actions={canRefresh && !busy && <Button T={T} size="sm" variant="subtle" icon={RefreshCw} onClick={refresh} data-ai-refresh="">Refresh</Button>} />
      </div>
    </div>
  );
}

// ─── 2. Risk suggestions ─────────────────────────────────────────────────────
const LEVEL = (v) => { const x = String(v || "").toLowerCase();
  return /^(h|crit|very h|severe)/.test(x) ? "high" : /^l/.test(x) ? "low" : "medium"; };
const CATS = ["financial", "schedule", "technical", "vendor", "regulatory", "resource", "safety"];
const CAT = (v) => { const x = String(v || "").toLowerCase().trim();
  if (CATS.includes(x)) return x;
  if (/vendor|contract|supplier|procure/.test(x)) return "vendor";
  if (/financ|budget|cost|money|fund/.test(x)) return "financial";
  if (/sched|time|delay|deadline/.test(x)) return "schedule";
  if (/regulat|complian|legal|approv|permit|accredit/.test(x)) return "regulatory";
  if (/resourc|staff|people|manpower|hr\b/.test(x)) return "resource";
  if (/safe|health|hse|fire/.test(x)) return "safety";
  return "technical"; };
const SEV_TONE = (T, p, i) => { const s = (p === "high" && i === "high") ? 3 : (p === "high" || i === "high") && (p !== "low" && i !== "low") ? 2 : 1;
  return s === 3 ? T.danger : s === 2 ? (T.orange || T.warning) : T.warning; };
const CAT_LABEL = { financial:"Financial", schedule:"Schedule", technical:"Technical", vendor:"Vendor / Contractor", regulatory:"Regulatory", resource:"Resource", safety:"Safety" };
const LVL_LABEL = { low:"Low", medium:"Medium", high:"High" };

export function RiskSuggestions({ T, session, supa, projectId, onAccepted, onOpenTab }) {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState(null);
  const [state, setState] = useState({});   // id → "accepted" | "dismissed"
  const [busy, setBusy] = useState(null);
  const canDecide = canEditPmo(session);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const r = await supa(`/rest/v1/ai_suggestions?kind=eq.risk&status=eq.open&project_id=eq.${projectId}&select=*&order=created_at.desc`, {}, tok(session));
      setRows(Array.isArray(r) ? r : []);
    } catch (e) { setErr(e.message || "Could not load the suggestions."); setRows([]); }
  }, [projectId]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!aiSkip()) load(); }, [load]);
  if (aiSkip()) return null;

  const decide = async (s, status) => supa(`/rest/v1/ai_suggestions?id=eq.${s.id}`, { method:"PATCH", headers:{ Prefer:"return=minimal" },
    body: JSON.stringify(status === "open" ? { status, decided_by:null, decided_at:null } : { status, decided_by: session.user_id, decided_at: nowIso() }) }, tok(session));

  const accept = async (s) => {
    const b = s.body || {};
    setBusy(s.id);
    try {
      // Same columns and values as the Risk Register's own form (RiskRegister.jsx RiskFormModal).
      await supa("/rest/v1/project_risks", { method:"POST", headers:{ Prefer:"return=minimal" }, body: JSON.stringify({
        project_id: projectId, title: (b.title || s.title || "").slice(0, 300), description: b.description || null,
        category: CAT(b.category), probability: LEVEL(b.probability), impact: LEVEL(b.impact), status: "open",
        owner: null, mitigation_plan: b.mitigation || null,
        date_identified: todayPkt(), date_last_reviewed: todayPkt(),
        created_by_name: session.username || session.full_name }) }, tok(session));
      await decide(s, "accepted");
      setState(x => ({ ...x, [s.id]: "accepted" }));
      toast({ tone:"success", title:"Risk added", message:`"${b.title || s.title}" is now in this project's risk register.` });
      onAccepted?.();
    } catch (e) { toast({ tone:"warning", title:"Not added", message: e.message || "The risk could not be saved." }); }
    setBusy(null);
  };
  const dismiss = async (s) => {
    setBusy(s.id);
    try { await decide(s, "dismissed"); setState(x => ({ ...x, [s.id]: "dismissed" })); }
    catch (e) { toast({ tone:"warning", title:"Not saved", message: e.message }); }
    setBusy(null);
  };
  const undo = async (s) => {
    setBusy(s.id);
    try { await decide(s, "open"); setState(x => { const y = { ...x }; delete y[s.id]; return y; }); }
    catch (e) { toast({ tone:"warning", title:"Not saved", message: e.message }); }
    setBusy(null);
  };

  if (rows === null) return <AiThinking T={T} label="Looking for suggested risks" lines={1} compact data-ai-risk-loading="" />;
  if (err) return <AiError T={T} compact message="Suggested risks could not load right now." detail={err} onRetry={load} />;
  if (!rows.length) return null;
  const open = rows.filter(s => !state[s.id]).length;
  const ctx = { onOpenDoc: (id, page) => openAttachment(supa, session, id, page), onOpenTab };

  return (
    <section data-ai-risk-suggestions="" aria-label="Risks suggested by the assistant" style={{ display:"flex", flexDirection:"column", gap:SP.sm, minWidth:0 }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
        <AiBadge T={T} />
        <span style={{ fontFamily:brandSerif(), fontSize:16, fontWeight:600, color:T.text }}>
          {open ? `${open} risk${open === 1 ? "" : "s"} suggested by the assistant` : "Suggestions handled"}</span>
        <span style={{ ...TYPE.caption, color:T.muted }}>
          {canDecide ? "Read from this project's documents and photos. Add the ones that are real; dismiss the rest."
            : "Read from this project's documents and photos. The PMO decides which to add."}</span>
      </div>
      <div style={{ display:"grid", gap:SP.sm, gridTemplateColumns:"repeat(auto-fill, minmax(min(420px, 100%), 1fr))" }}>
        {rows.map(s => {
          const b = s.body || {};
          const p = LEVEL(b.probability), i = LEVEL(b.impact);
          const detail = <>
            {b.description && <span style={{ display:"block" }}>{b.description}</span>}
            <span style={{ display:"flex", flexWrap:"wrap", gap:6, marginTop:6 }}>
              {[CAT_LABEL[CAT(b.category)], `Probability ${LVL_LABEL[p]}`, `Impact ${LVL_LABEL[i]}`].map(t =>
                <span key={t} style={{ ...TYPE.caption, color:T.textSoft || T.text, padding:"1px 8px", borderRadius:R.pill, border:`1px solid ${T.border}` }}>{t}</span>)}
            </span>
            {b.mitigation && <span style={{ display:"block", marginTop:6 }}><b style={{ color:T.textSoft || T.text }}>Mitigation: </b>{b.mitigation}</span>}
          </>;
          return <AiSuggestion key={s.id} T={T} kind="Suggested risk" icon={ShieldAlert} tone={SEV_TONE(T, p, i)}
            title={b.title || s.title} detail={detail} sources={chips(b.source, ctx)}
            state={state[s.id] || "open"} readOnly={!canDecide} busy={busy === s.id} acceptLabel="Add to risks"
            onAccept={() => accept(s)} onDismiss={() => dismiss(s)} onUndo={state[s.id] === "dismissed" ? () => undo(s) : undefined}
            data-suggestion-id={s.id} />;
        })}
      </div>
    </section>
  );
}

// ─── 3. Document readings ────────────────────────────────────────────────────
// One fetch per project, shared by the strip and every row; a confirm updates everyone.
const docStore = new Map();   // projectId → { rows, err, p, subs:Set }
function docEntry(projectId) {
  let e = docStore.get(projectId);
  if (!e) { e = { rows: null, err: null, p: null, subs: new Set() }; docStore.set(projectId, e); }
  return e;
}
const docNotify = (e) => e.subs.forEach(f => f());
function useDocReadings(supa, session, projectId) {
  const e = docEntry(projectId);
  const [, tick] = useState(0);
  useEffect(() => {
    if (aiSkip()) return;
    const f = () => tick(n => n + 1); e.subs.add(f);
    if (!e.rows && !e.p) {
      e.p = supa(`/rest/v1/document_readings?project_id=eq.${projectId}&select=*`, {}, tok(session))
        .then(r => { e.rows = Array.isArray(r) ? r : []; e.err = null; })
        .catch(x => { e.err = x.message || "Could not load"; })
        .finally(() => { e.p = null; docNotify(e); });
    } else if (e.rows || e.err) f();   // loaded before this one subscribed
    return () => { e.subs.delete(f); };
  }, [projectId, e]);   // eslint-disable-line react-hooks/exhaustive-deps
  // A fresh entry: the effect above runs again for it and fetches.
  const reload = () => { docStore.delete(projectId); docNotify(e); };
  return { rows: e.rows, err: e.err, entry: e, reload };
}

export function DocAiStrip({ T, session, supa, projectId, total }) {
  const { rows, err, reload } = useDocReadings(supa, session, projectId);
  if (aiSkip()) return null;
  if (err) return <div style={{ marginBottom:SP.md }}><AiError T={T} compact message="The AI readings of these documents could not load right now."
    detail={err} onRetry={reload} /></div>;
  if (!rows) return null;
  const read = rows.filter(r => r.status === "read");
  const checked = read.filter(r => r.confirmed).length;
  const failed = rows.filter(r => r.status === "failed").length;
  const a = aiTokens(T);
  const pct = total ? Math.min(1, read.length / total) : 0;
  return (
    <div data-ai-doc-strip="" style={{ display:"flex", alignItems:"center", gap:SP.md, flexWrap:"wrap", marginBottom:SP.md,
      padding:"9px 14px", borderRadius:R.md, border:"1px solid transparent",
      background:`${a.wash} padding-box, linear-gradient(${T.surface}, ${T.surface}) padding-box, ${a.edge} border-box` }}>
      <AiBadge T={T} />
      <span style={{ ...TYPE.bodySm, fontWeight:600, color:T.text }}>
        {read.length ? `${read.length} of ${total} document${total === 1 ? "" : "s"} read by AI` : "No documents read by AI yet"}</span>
      {read.length > 0 && <span aria-hidden="true" style={{ flex:"0 1 160px", minWidth:60, height:5, borderRadius:R.pill, overflow:"hidden",
        background: isLight(T) ? "rgba(16,42,71,0.08)" : "rgba(255,255,255,0.08)" }}>
        <span className="ds-grow" style={{ display:"block", width:`${pct * 100}%`, height:"100%", borderRadius:R.pill,
          background:`linear-gradient(90deg, ${a.gold}, ${a.indigo})` }} /></span>}
      <span style={{ ...TYPE.caption, color:T.muted }}>
        {[read.length ? `${checked} checked by the PMO` : null, failed ? `${failed} could not be read` : null,
          read.length ? "open a reading under its file" : "readings appear under each file once the assistant has read it"].filter(Boolean).join(" · ")}</span>
    </div>
  );
}

export function DocAiReading({ T, session, supa, projectId, attachmentId, fileName, isCompact }) {
  const { rows, entry } = useDocReadings(supa, session, projectId);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [allFacts, setAllFacts] = useState(false);
  if (aiSkip() || !rows) return null;
  const r = rows.find(x => x.attachment_id === attachmentId);
  if (!r || r.status === "skipped") return null;
  const canConfirm = canEditPmo(session);
  const failed = r.status === "failed";
  const a = aiTokens(T);
  const setRow = (patch) => { Object.assign(r, patch); docNotify(entry); };

  const save = async (confirmed) => {
    setBusy(true);
    const full = confirmed ? { confirmed:true, confirmed_by: session.user_id, confirmed_at: nowIso() } : { confirmed:false, confirmed_by:null, confirmed_at:null };
    try {
      try {
        await supa(`/rest/v1/document_readings?id=eq.${r.id}`, { method:"PATCH", headers:{ Prefer:"return=minimal" }, body: JSON.stringify(full) }, tok(session));
      } catch (e) {
        // Older table without the confirmed_by / confirmed_at columns: confirm on its own.
        if (!/confirmed_(by|at)|column|schema cache|PGRST204/i.test(e.message || "")) throw e;
        await supa(`/rest/v1/document_readings?id=eq.${r.id}`, { method:"PATCH", headers:{ Prefer:"return=minimal" }, body: JSON.stringify({ confirmed }) }, tok(session));
      }
      setRow(full);
      if (confirmed) toast({ tone:"success", title:"Reading confirmed", message:`${r.title || fileName} is marked as checked by the PMO.`, undo: () => save(false) });
    } catch (e) { toast({ tone:"warning", title:"Not saved", message: e.message }); }
    setBusy(false);
  };

  const facts = Array.isArray(r.facts) ? r.facts.filter(f => f && (f.label || f.value)) : [];
  const shownFacts = allFacts ? facts : facts.slice(0, 8);
  const by = r.confirmed ? (r.confirmed_by && r.confirmed_by === session.user_id ? (session.full_name || session.username) : "the PMO") : undefined;
  const typeChip = r.doc_type && <span style={{ ...TYPE.caption, fontWeight:600, color:a.indigoInk, padding:"1px 8px", borderRadius:R.pill,
    background:`${a.indigo}${isLight(T) ? "12" : "1F"}`, border:`1px solid ${a.indigo}40`, whiteSpace:"nowrap" }}>{r.doc_type}</span>;
  const openDoc = (page) => openAttachment(supa, session, attachmentId, page);
  const pad = isCompact ? "0 10px 10px 10px" : "0 14px 12px 62px";

  return (
    <div data-ai-doc-reading={r.id} data-file-ai={fileName} style={{ padding:pad, background:"var(--ds-row)" }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="pmo-focusable"
        style={{ display:"flex", alignItems:"center", gap:8, width:"100%", minWidth:0, textAlign:"left", cursor:"pointer",
          padding:"6px 10px", borderRadius:R.md, font:"inherit", color:T.text,
          background:`${a.indigo}${isLight(T) ? "0A" : "12"}`, border:`1px solid ${a.indigo}${isLight(T) ? "2E" : "33"}` }}>
        <AiBadge T={T} live={false} />
        {typeChip}
        <span style={{ flex:1, minWidth:0, ...TYPE.caption, fontSize:12, color: failed ? T.muted : T.textSoft || T.text,
          overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
          {failed ? "The assistant could not read this file" : (r.title ? `${r.title}: ` : "") + firstSentence(r.summary)}</span>
        {!isCompact && !failed && <AiStatePill T={T} state={r.confirmed ? "checked" : "unchecked"} checkedBy={by} checkedAt={r.confirmed_at} />}
        <ChevronDown size={14} color={T.muted} aria-hidden="true" style={{ flexShrink:0, transform: open ? "rotate(180deg)" : "none", transition:"transform .2s" }} />
      </button>
      {open && (failed ? (
        <div style={{ marginTop:8 }}><AiError T={T} compact message={r.error ? `Not read: ${r.error}` : "The assistant could not read this file. Open it from the row above."} /></div>
      ) : (
        <div style={{ marginTop:8 }}>
          <AiCard T={T} compact kicker="Document reading" title={r.title || fileName} data-ai-doc-card=""
            state={r.confirmed ? "checked" : "unchecked"}
            checkedBy={by} checkedAt={r.confirmed_at} headerRight={typeChip}
            model={r.model} at={r.created_at} canConfirm={canConfirm} busy={busy}
            onConfirm={() => save(true)} onUnconfirm={() => save(false)}
            footerNote={r.pages ? `${r.pages} page${r.pages === 1 ? "" : "s"}` : undefined}>
            {r.summary && <p style={{ margin:0, ...TYPE.bodySm, lineHeight:1.6, color:T.textSoft || T.text }}>{r.summary}</p>}
            {facts.length > 0 && <dl style={{ margin:`${SP.md}px 0 0`, display:"grid", gridTemplateColumns: isCompact ? "1fr" : "minmax(120px, 34%) minmax(0, 1fr) auto",
              columnGap:SP.md, rowGap: isCompact ? 2 : 6, alignItems:"baseline" }}>
              {shownFacts.map((f, i) => [
                <dt key={"l" + i} style={{ ...TYPE.caption, color:T.muted, marginTop: isCompact && i ? 6 : 0 }}>{f.label}</dt>,
                <dd key={"v" + i} style={{ margin:0, ...TYPE.bodySm, fontWeight:600, color:T.text, overflowWrap:"anywhere" }}>{String(f.value ?? "—")}</dd>,
                <dd key={"p" + i} style={{ margin:0 }}>{f.page != null && f.page !== "" &&
                  <SourceChip T={T} name={isCompact ? "Open" : "Open file"} page={f.page} max={80} onClick={() => openDoc(f.page)} />}</dd>,
              ])}
            </dl>}
            {facts.length > 8 && <button type="button" onClick={() => setAllFacts(v => !v)} className="pmo-focusable"
              style={{ marginTop:SP.sm, background:"none", border:0, padding:0, cursor:"pointer", ...TYPE.caption, fontWeight:700, color:a.indigoInk }}>
              {allFacts ? "Show fewer facts" : `Show all ${facts.length} facts`}</button>}
          </AiCard>
        </div>
      ))}
    </div>
  );
}

// ─── 4. Media captions ───────────────────────────────────────────────────────
const mediaStore = new Map();   // projectId | "*" → { map, p, subs }
export async function loadMediaReadings(supa, session, projectId) {
  const k = projectId || "*";
  let e = mediaStore.get(k);
  if (e?.map) return e.map;
  if (!e) { e = { map: null, p: null, subs: new Set() }; mediaStore.set(k, e); }
  if (!e.p) e.p = supa(`/rest/v1/media_readings?${projectId ? `project_id=eq.${projectId}&` : ""}status=eq.read&select=id,attachment_id,project_id,caption,visible_work,stage_guess,tags,confirmed,model,created_at&limit=2000`, {}, tok(session))
    .then(r => { e.map = new Map((Array.isArray(r) ? r : []).map(x => [x.attachment_id, x])); e.subs.forEach(f => f()); return e.map; })
    .finally(() => { e.p = null; });
  return e.p;
}
function useMedia(supa, session, projectId) {
  const k = projectId || "*";
  const [map, setMap] = useState(() => mediaStore.get(k)?.map || null);
  useEffect(() => {
    if (aiSkip()) return;
    let on = true;
    loadMediaReadings(supa, session, projectId).then(m => { if (on) setMap(m); }).catch(() => { if (on) setMap(new Map()); });
    return () => { on = false; };
  }, [k]);   // eslint-disable-line react-hooks/exhaustive-deps
  return map;
}
const stageLabel = (s) => { const t = String(s || "").replace(/[_-]+/g, " ").trim(); return t ? t[0].toUpperCase() + t.slice(1) : ""; };

// variant: "panel" (under the Site Visit stage), "lightbox" (dark full screen, one line), "aside" (Gallery lightbox panel)
export function MediaAiCaption({ T, session, supa, projectId, attachmentId, reading, variant = "panel", align = "center" }) {
  const map = useMedia(supa, session, reading ? "__none__" : projectId);
  if (aiSkip()) return null;
  const r = reading || map?.get(attachmentId);
  if (!r || !r.caption) return null;
  const a = aiTokens(T);
  const tags = (r.tags || []).slice(0, variant === "lightbox" ? 0 : 6);
  if (variant === "lightbox") return (
    <div key={attachmentId} className="ai-rise" data-ai-media-caption="" style={{ display:"flex", justifyContent:align, alignItems:"center", gap:8,
      flexWrap:"wrap", margin: align === "center" ? "0 auto 6px" : 0, maxWidth:"min(900px, 92vw)", padding: align === "center" ? "0 12px" : 0 }}>
      <AiBadge T={T} onDark live={false} title="Caption written by the assistant, not checked" />
      <span style={{ fontFamily:brandSerif(), fontSize:15, color:"#fff", lineHeight:1.4 }}>{r.caption}</span>
      {r.stage_guess && <span style={{ ...TYPE.caption, color:"rgba(255,255,255,.75)", padding:"1px 8px", borderRadius:R.pill, border:"1px solid rgba(255,255,255,.25)" }}>{stageLabel(r.stage_guess)}</span>}
    </div>
  );
  if (variant === "aside") return (
    <div key={attachmentId} className="ai-rise" data-ai-media-caption="" style={{ display:"flex", flexDirection:"column", gap:8, padding:"12px 14px", borderRadius:12,
      background:"rgba(255,255,255,.05)", border:`1px solid ${a.gold}40` }}>
      <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
        <AiBadge T={T} onDark live={false} />
        <span style={{ ...TYPE.caption, fontWeight:700, letterSpacing:".06em", textTransform:"uppercase", color:"rgba(255,255,255,.6)", fontSize:10 }}>What the assistant sees</span>
      </div>
      <div style={{ fontFamily:brandSerif(), fontSize:15, lineHeight:1.45, color:"#fff" }}>{r.caption}</div>
      {r.visible_work && <div style={{ ...TYPE.caption, color:"rgba(255,255,255,.72)", lineHeight:1.5 }}>{r.visible_work}</div>}
      <div style={{ display:"flex", flexWrap:"wrap", gap:5 }}>
        {r.stage_guess && <span style={{ ...TYPE.caption, fontWeight:700, color:"#0B1526", background:"#E8C46A", padding:"1px 8px", borderRadius:R.pill }}>{stageLabel(r.stage_guess)}</span>}
        {tags.map(t => <span key={t} style={{ ...TYPE.caption, color:"rgba(255,255,255,.8)", padding:"1px 8px", borderRadius:R.pill, border:"1px solid rgba(255,255,255,.2)" }}>#{t}</span>)}
      </div>
      <div style={{ ...TYPE.caption, fontSize:10.5, color:"rgba(255,255,255,.45)" }}>{r.confirmed ? "Checked by the PMO" : "AI caption · not checked"}</div>
    </div>
  );
  return (
    <div key={attachmentId} className="ai-rise" data-ai-media-caption="" style={{ marginTop:SP.md, display:"flex", alignItems:"flex-start", gap:SP.md, flexWrap:"wrap",
      padding:"10px 14px", borderRadius:R.md, border:"1px solid transparent", minWidth:0,
      background:`${a.wash} padding-box, linear-gradient(${T.surface}, ${T.surface}) padding-box, ${a.edge} border-box` }}>
      <span aria-hidden="true" style={{ width:30, height:30, borderRadius:R.md, flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center",
        background:`linear-gradient(135deg, ${a.gold}2E, ${a.indigo}2E)`, border:`1px solid ${a.gold}40` }}><Camera size={14} color={a.goldInk} /></span>
      <div style={{ flex:"1 1 240px", minWidth:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
          <AiBadge T={T} live={false} />
          <span style={{ ...TYPE.label, color:T.muted }}>What the assistant sees</span>
          {r.stage_guess && <span style={{ ...TYPE.caption, fontWeight:700, color: T.textOf ? T.textOf(T.gold) : T.gold, padding:"0 8px",
            borderRadius:R.pill, background:`${T.gold}1A`, border:`1px solid ${T.gold}55` }}>{stageLabel(r.stage_guess)}</span>}
        </div>
        <div style={{ fontFamily:brandSerif(), fontSize:15, lineHeight:1.45, color:T.text, marginTop:3, overflowWrap:"anywhere" }}>{r.caption}</div>
        {r.visible_work && <div style={{ ...TYPE.caption, color:T.muted, marginTop:2, lineHeight:1.5 }}>{r.visible_work}</div>}
        {tags.length > 0 && <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginTop:6 }}>
          {tags.map(t => <span key={t} style={{ display:"inline-flex", alignItems:"center", gap:3, ...TYPE.caption, color:a.indigoInk, padding:"0 8px",
            borderRadius:R.pill, background:`${a.indigo}${isLight(T) ? "10" : "1A"}`, border:`1px dashed ${a.indigo}55` }}><Tag size={10} aria-hidden="true" />{t}</span>)}
        </div>}
      </div>
      <AiStatePill T={T} state={r.confirmed ? "checked" : "unchecked"} label={r.confirmed ? undefined : "AI caption · not checked"} />
    </div>
  );
}

// Gallery: AI tag chips (most common first). Clicking one filters the wall; again clears it.
export function GalleryAiTags({ T, tags, value, onChange, max = 12 }) {
  if (!tags?.length) return null;
  const a = aiTokens(T);
  return (
    <div data-ai-gallery-tags="" role="group" aria-label="Filter by what the assistant sees" style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", flexBasis:"100%" }}>
      <AiBadge T={T} live={false} title="Tags written by the assistant from each photo" />
      <span style={{ ...TYPE.caption, color:T.muted }}>Seen in the photos:</span>
      {tags.slice(0, max).map(([t, n]) => {
        const on = value === t;
        return <button key={t} type="button" aria-pressed={on} onClick={() => onChange(on ? "" : t)} className="pmo-focusable ai-src"
          style={{ display:"inline-flex", alignItems:"center", gap:4, padding:"3px 10px", borderRadius:R.pill, cursor:"pointer",
            font:`600 11.5px/1.4 ${FONT.body}`, color: on ? (isLight(T) ? "#fff" : "#0B1526") : a.indigoInk,
            background: on ? a.indigo : `${a.indigo}${isLight(T) ? "10" : "1A"}`, border:`1px solid ${on ? a.indigo : a.indigo + "55"}` }}>
          <Tag size={10} aria-hidden="true" />{t}<span style={{ opacity:.7, fontWeight:500 }}>{n}</span>{on && <X size={10} aria-hidden="true" />}
        </button>;
      })}
    </div>
  );
}

// ─── 5. Catch me up ──────────────────────────────────────────────────────────
export function CatchUpButton({ T, session, supa, projectId, pastProjectId, name, onDark, onOpenTab, size = "md" }) {
  const [open, setOpen] = useState(false);
  const [res, setRes] = useState(null);
  const [err, setErr] = useState(null);
  const [t0, setT0] = useState(null);
  const ctl = useRef(null);
  const a = aiTokens(T);
  if (aiSkip()) return null;

  const run = async () => {
    const c = new AbortController(); ctl.current?.abort(); ctl.current = c;
    setErr(null); setRes(null); setT0(Date.now());
    try {
      const j = await aiCall(supa, tok(session), "catchup", projectId ? { project_id: projectId } : { past_project_id: pastProjectId }, { signal: c.signal });
      if (!c.signal.aborted) setRes(j);
    } catch (e) { if (e.name !== "AbortError") setErr(e.message || "The assistant could not answer right now."); }
    setT0(null);
  };
  const start = () => { setOpen(true); if (!res && !t0) run(); };
  const close = () => { ctl.current?.abort(); setT0(null); setOpen(false); };
  const ctx = { onOpenDoc: (id, page) => openAttachment(supa, session, id, page), onOpenTab: onOpenTab ? (t) => { close(); onOpenTab(t); } : undefined };
  const items = (Array.isArray(res?.items) ? res.items : []).filter(x => x && (x.text || typeof x === "string"));

  return (<>
    <button type="button" onClick={start} data-ai-catchup="" className="pmo-focusable pmo-btn"
      title="A short summary of what has changed on this project"
      style={{ display:"inline-flex", alignItems:"center", gap:7, cursor:"pointer", whiteSpace:"nowrap",
        padding: size === "sm" ? "5px 12px" : "8px 15px", borderRadius:R.pill, font:`600 ${size === "sm" ? 12 : 13}px/1.2 ${FONT.body}`,
        color:T.text, border:"1px solid transparent",
        background:`${a.wash} padding-box, linear-gradient(${T.surface}, ${T.surface}) padding-box, ${a.edge} border-box`,
        boxShadow: onDark ? `0 0 0 3px ${a.gold}1A, 0 8px 22px -10px ${a.indigo}CC` : `0 6px 18px -10px ${a.indigo}AA` }}>
      <Sparkles size={size === "sm" ? 13 : 14} color={a.goldInk} className="ai-spark" aria-hidden="true" />Catch me up
    </button>
    {open && (
      <Dialog T={T} title="Catch me up" sub={name} icon={History} tone={a.gold} onClose={close} width={600} data-ai-catchup-dialog=""
        footer={t0 ? undefined : <>
          {res && <span style={{ ...TYPE.caption, color:T.muted, marginRight:"auto" }}>{[res.model, fmtAiMs(res.ms || res.clientMs)].filter(Boolean).join(" · ")}</span>}
          {res && <Button T={T} size="sm" variant="ghost" icon={RefreshCw} onClick={run}>Ask again</Button>}
          <Button T={T} size="sm" variant="gold" onClick={close}>Done</Button>
        </>}>
        {t0 ? <AiThinking T={T} framed={false} label="Catching up on this project" startedAt={t0} lines={4} onCancel={close} />
        : err ? <AiError T={T} message="The assistant could not catch up on this project right now." detail={err} onRetry={run} />
        : res ? (
          <div style={{ display:"flex", flexDirection:"column", gap:SP.md }} data-ai-catchup-result="">
            <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
              <AiBadge T={T} /><AiStatePill T={T} state="unchecked" label="AI summary · not checked" />
            </div>
            {res.summary && <p className="ai-rise" style={{ margin:0, fontFamily:brandSerif(), fontSize:16, lineHeight:1.55, color:T.text }}>{res.summary}</p>}
            {items.length > 0 ? (
              <ol style={{ listStyle:"none", margin:0, padding:0, display:"flex", flexDirection:"column", gap:6, position:"relative" }}>
                {items.map((it, i) => {
                  const text = typeof it === "string" ? it : it.text;
                  // The ai function sends source as a label string with kind / attachment_id beside it on the item.
                  const src = typeof it === "string" ? null : sourceChip(typeof it.source === "string" && (it.kind || it.attachment_id)
                    ? { label: it.source, kind: it.kind, attachment_id: it.attachment_id, project_id: it.project_id } : it.source, ctx);
                  return <li key={i} className="ai-rise" style={{ animationDelay:`${Math.min(i, 10) * 60}ms`, display:"flex", gap:10, alignItems:"flex-start",
                    padding:"8px 10px", borderRadius:R.md, background:T.surfaceRaised, border:`1px solid ${T.border}` }}>
                    <span aria-hidden="true" style={{ width:8, height:8, borderRadius:"50%", marginTop:6, flexShrink:0,
                      background:`linear-gradient(135deg, ${a.gold}, ${a.indigo})` }} />
                    <span style={{ flex:1, minWidth:0 }}>
                      <span style={{ ...TYPE.bodySm, color:T.text, display:"block", overflowWrap:"anywhere" }}>{text}</span>
                      {(it.at || src) && <span style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", marginTop:3 }}>
                        {it.at && <span style={{ ...TYPE.caption, color:T.muted }}>{aiStamp(it.at).replace(/, \d\d:\d\d$/, "")}</span>}
                        {src && <SourceChip T={T} {...src} />}
                      </span>}
                    </span>
                  </li>;
                })}
              </ol>
            ) : !res.summary && <AiEmpty T={T} compact celebrate title="Nothing new" message="No change on this project since it was last looked at." />}
          </div>
        ) : null}
      </Dialog>
    )}
  </>);
}
