// Super AI: "Today's briefing" at the top of the Capex Dashboard, below the hero and above the
// tabs, for the PMO and the Head PMO only (App.jsx decides; ai_daily scope 'pmo').
// Reads today's cached row directly (PostgREST, RLS), else asks the `ai` function (action briefing).
// The PMO can Refresh. Always starts closed (PMO, 22 Dec 2026): a click on the line opens it, and it closes
// again on a tab switch (closeKey), on leaving the page and at the next sign-in. Nothing is remembered.
// Never touches the hero figures or any data-kpi element. The Simulation shows it only once a stored answer is there.
import { useState, useEffect, useCallback, useRef } from "react";
import { ChevronDown, RefreshCw, ArrowUpRight, FolderOpen, FileText, Sun, BarChart3, Camera } from "lucide-react";
import { TYPE, SP, R, FONT } from "../theme.js";
import { Button } from "../ui.jsx";
import { brandSerif } from "../brandSerif.js";
import { canEditPmo } from "../headView.js";
import { aiCall } from "../aiApi.js";
import { AiBadge, AiStatePill, AiThinking, SourceChip, aiTokens, aiStamp, fmtAiMs, aiModelLabel } from "../aikit.jsx";
import { ClaudeAway, claudeAway } from "./ClaudeAway.jsx";
import { pktToday, pktDay, briefingScope, toneColor, normSource, loadAttachments, openAttachment } from "./aiData.js";

let cssDone = false;
function injectCss() {
  if (cssDone || typeof document === "undefined") return;
  cssDone = true;
  const s = document.createElement("style");
  s.setAttribute("data-pmo-ai-briefing", "");
  s.textContent = `
  @keyframes aibAurora { 0% { transform: translateX(-30%) scaleY(1); } 50% { transform: translateX(10%) scaleY(1.15); } 100% { transform: translateX(-30%) scaleY(1); } }
  @keyframes aibIn { from { opacity:0; transform: translateY(8px); } to { opacity:1; transform:none; } }
  @keyframes aibSun { 0%,100% { transform: rotate(0deg) scale(1); opacity:.9; } 50% { transform: rotate(18deg) scale(1.06); opacity:1; } }
  .aib-aurora { position:absolute; inset:-40% -20% auto -20%; height:180%; pointer-events:none; animation: aibAurora 18s ease-in-out infinite; }
  .aib-item { animation: aibIn .5s cubic-bezier(.2,.7,.2,1) both; transition: transform .18s ease, border-color .18s ease, background .18s ease; }
  .aib-item[data-link]:hover { transform: translateY(-1px); }
  .aib-sun { animation: aibSun 7s ease-in-out infinite; transform-origin: 50% 50%; }
  .aib-chev { transition: transform .25s ease; }
  .aib-body { animation: aibIn .35s ease both; }
  @media (prefers-reduced-motion: reduce) {
    .aib-aurora, .aib-item, .aib-sun, .aib-body { animation: none !important; }
    .aib-item[data-link]:hover { transform:none; }
  }`;
  document.head.appendChild(s);
}

const TONE_WORD = { good: "On track", warn: "Watch", bad: "Needs action" };

export function TodaysBriefing({ T, session, supa, onSelectProject, isCompact, closeKey }) {
  injectCss();
  const a = aiTokens(T);
  const light = T.mode === "light";
  const scope = briefingScope(session);
  const canRefresh = canEditPmo(session);
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [closeKey]);
  const [state, setState] = useState({ phase: "loading" });   // loading | ready | error; no = Claude gave no answer (claudeAway)
  const [startedAt, setStartedAt] = useState(Date.now());
  const [refreshing, setRefreshing] = useState(false);
  const [atts, setAtts] = useState({});
  const [more, setMore] = useState(false);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  // by: "Claude" or "Gemini" when a person pressed Try again or Use Gemini. Only then can the request carry gemini.
  const load = useCallback(async (refresh = false, by = "") => {
    if (!session?.access_token || !scope) return;
    setStartedAt(Date.now());
    if (refresh) setRefreshing(true); else setState({ phase: "loading", by });
    try {
      let row = null;
      if (!refresh) {
        const rows = await supa(`/rest/v1/ai_daily?select=day,scope,content,model,created_at&day=eq.${pktToday()}&scope=eq.${encodeURIComponent(scope)}&limit=1`,
          {}, session.access_token);
        row = Array.isArray(rows) && rows[0] ? rows[0] : null;
      }
      if (!row) {
        const j = await aiCall(supa, session.access_token, "briefing", { ...(refresh ? { refresh: true } : {}), ...(by === "Gemini" ? { gemini: true } : {}) });
        row = { content: j.content, model: j.model, ms: j.ms, created_at: j.content?.as_of || new Date().toISOString() };
      }
      if (!alive.current) return;
      setState({ phase: "ready", row });
    } catch (e) {
      if (!alive.current) return;
      const no = claudeAway(e);
      setState(s => refresh && s.phase === "ready" ? { ...s, refreshError: e.message, no } : { phase: "error", error: e.message, no });
    } finally { if (alive.current) setRefreshing(false); }
  }, [session?.access_token, scope, supa]);

  useEffect(() => { load(false); }, [load]);

  const content = state.row?.content || null;
  const items = Array.isArray(content?.items) ? content.items.filter(it => it && it.text).slice(0, 7) : [];

  // Document sources: look up the files once, so a chip can open the document.
  useEffect(() => {
    const ids = items.map(it => normSource(it.source)?.attachment_id).filter(Boolean);
    if (!ids.length || !session?.access_token) return;
    loadAttachments(supa, session.access_token, ids).then(m => { if (alive.current) setAtts(m); });
  }, [state.row]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!scope || (window.__PMO_SIM__ && state.phase !== "ready")) return null;
  const toggle = () => setOpen(v => !v);
  const onLine = (e) => {
    if (e.target.closest("button, a")) return;                                  // Refresh, Try again, the chevron
    if (String(window.getSelection?.() || "").trim()) return;                   // selecting the text is not a click
    toggle();
  };
  const counts = { bad: 0, warn: 0, good: 0 };
  items.forEach(it => { if (counts[it.tone] != null) counts[it.tone]++; });
  const asOf = content?.as_of || state.row?.created_at;

  const chipFor = (it) => {
    const src = normSource(it.source);
    if (!src) return null;
    const att = src.attachment_id ? atts[src.attachment_id] : null;
    if (att) return { name: src.label || att.file_name, page: src.page, icon: att.kind === "site_visit" ? Camera : FileText,
      onClick: (e) => { e.stopPropagation(); openAttachment(supa, session.access_token, att).catch(() => {}); } };
    if (src.project_id && onSelectProject) return { name: src.label, icon: FolderOpen,
      onClick: (e) => { e.stopPropagation(); onSelectProject(src.project_id); } };
    return { name: src.label, page: src.page, icon: src.kind === "doc" ? FileText : src.kind === "photo" ? Camera : BarChart3 };
  };

  return (
    <section data-ai-briefing="" aria-label="Today's briefing" className="pmo-in"
      style={{ position:"relative", flexShrink:0, minWidth:0, borderRadius:R.lg, overflow:"hidden", color:T.text,
        border:"1px solid transparent",
        background:`${a.wash} padding-box, linear-gradient(${T.surface}, ${T.surface}) padding-box, ${a.edge} border-box`,
        boxShadow: light ? `0 1px 2px rgba(16,42,71,0.06), 0 16px 34px -22px ${a.indigo}66` : `0 18px 40px -26px ${a.indigo}aa`,
        animationDelay:"60ms" }}>
      <span aria-hidden="true" className="aib-aurora" style={{
        background:`radial-gradient(40% 60% at 20% 40%, ${a.gold}${light ? "1A" : "22"}, transparent 70%), radial-gradient(35% 55% at 75% 30%, ${a.indigo}${light ? "18" : "26"}, transparent 70%)` }} />
      {/* Header: always visible (it is the collapsed state). The whole line toggles for a pointer; the
          chevron button is the keyboard and screen-reader control. */}
      <div onClick={onLine} data-ai-briefing-line="" style={{ position:"relative", cursor:"pointer", display:"flex", alignItems:"center", gap: isCompact ? SP.sm : SP.md,
        padding: isCompact ? `${SP.md}px ${SP.md}px` : `${SP.md}px ${SP.lg}px`, flexWrap:"wrap" }}>
        <span aria-hidden="true" style={{ width: isCompact ? 32 : 38, height: isCompact ? 32 : 38, borderRadius:"50%", flexShrink:0,
          display:"flex", alignItems:"center", justifyContent:"center",
          background:`radial-gradient(circle at 35% 30%, ${a.gold}77, ${a.indigo}55 72%)`, boxShadow:`0 0 18px ${a.gold}44` }}>
          <Sun className="aib-sun" size={isCompact ? 16 : 18} color="#FFFFFF" strokeWidth={2.2} />
        </span>
        <div style={{ flex: isCompact ? "1 1 0" : "1 1 200px", minWidth:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
            <AiBadge T={T} />
            <span style={{ ...TYPE.label, color:T.goldText || a.goldInk }}>Today's briefing</span>
            <span style={{ ...TYPE.caption, color:T.muted }}>
              {new Date(pktDay(asOf) + "T00:00:00").toLocaleDateString("en-GB", { weekday:"short", day:"numeric", month:"short" })}
              {asOf && state.phase === "ready" ? ` · as of ${aiStamp(asOf).split(", ")[1] || aiStamp(asOf)}` : ""}
            </span>
          </div>
          {!isCompact && state.phase === "ready" && content?.headline && (
            <h2 data-ai-briefing-headline="" style={{ margin:"3px 0 0", fontFamily:brandSerif(), fontWeight:600,
              fontSize: isCompact ? 16 : 19, lineHeight:1.3, color:T.text,
              ...(open ? {} : { whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }) }}>{content.headline}</h2>
          )}
          {state.phase === "loading" && state.by && !open && (
            <div role="status" style={{ marginTop:3, ...TYPE.bodySm, color:T.muted }}>{state.by} is writing today's briefing…</div>
          )}
          {state.phase === "error" && !state.no && (
            <div role="status" data-ai-briefing-error="" style={{ display:"flex", alignItems:"center", gap:SP.sm, flexWrap:"wrap", marginTop:3,
              ...TYPE.bodySm, color:T.muted }}>
              <span style={{ minWidth:0 }}>Today's briefing is not available right now. The figures below are live as always.</span>
              <Button T={T} size="sm" variant="ghost" icon={RefreshCw} onClick={() => load(false)}>Try again</Button>
            </div>
          )}
          {state.phase === "error" && <ClaudeAway T={T} no={state.no} compact style={{ marginTop:6 }}
            onRetry={() => load(false, "Claude")} onGemini={() => load(false, "Gemini")} />}
        </div>
        {!open && !isCompact && state.phase === "ready" && items.length > 0 && (
          <span aria-label={`${counts.bad} need action, ${counts.warn} to watch, ${counts.good} on track`}
            style={{ display:"inline-flex", alignItems:"center", gap:8, ...TYPE.caption, color:T.muted }}>
            {["bad","warn","good"].filter(k => counts[k]).map(k => (
              <span key={k} style={{ display:"inline-flex", alignItems:"center", gap:4 }}>
                <span style={{ width:7, height:7, borderRadius:"50%", background:toneColor(T, k) }} />{counts[k]}
              </span>))}
          </span>
        )}
        <div style={{ display:"flex", alignItems:"center", gap:6, marginLeft:"auto" }}>
          {state.phase === "ready" && !isCompact && <AiStatePill T={T} state={refreshing ? "working" : "unchecked"}
            label={refreshing ? "Refreshing" : "AI · not checked"} />}
          {canRefresh && state.phase === "ready" && open && (
            <Button T={T} size="sm" variant="ghost" icon={RefreshCw} onClick={() => load(true)} disabled={refreshing}
              data-ai-briefing-refresh="" title="Ask the assistant for a fresh briefing">{isCompact ? "" : "Refresh"}</Button>
          )}
          <button type="button" onClick={toggle} aria-expanded={open} data-ai-briefing-toggle="" aria-controls="pmo-ai-briefing-body"
            aria-label={open ? "Collapse today's briefing" : "Expand today's briefing"}
            className="pmo-focusable"
            style={{ width:30, height:30, borderRadius:R.pill, border:`1px solid ${T.border}`, background:"transparent",
              color:T.muted, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}>
            <ChevronDown size={16} className="aib-chev" style={{ transform: open ? "rotate(180deg)" : "none" }} />
          </button>
        </div>
      </div>

      {isCompact && state.phase === "ready" && content?.headline && (
        <h2 data-ai-briefing-headline="" onClick={onLine} style={{ cursor:"pointer", position:"relative", margin:0, padding:`0 ${SP.md}px ${open ? SP.sm : SP.md}px`,
          fontFamily:brandSerif(), fontWeight:600, fontSize:16.5, lineHeight:1.32, color:T.text,
          ...(open ? {} : { display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }) }}>{content.headline}</h2>
      )}
      {open && state.phase !== "error" && (
        <div id="pmo-ai-briefing-body" className="aib-body" style={{ position:"relative", padding: isCompact ? `0 ${SP.md}px ${SP.md}px` : `0 ${SP.lg}px ${SP.lg}px` }}>
          {state.phase === "loading" && (
            <AiThinking T={T} compact framed={false} lines={2} startedAt={startedAt} label="Preparing today's briefing" />
          )}
          {state.phase === "ready" && items.length === 0 && (
            <div style={{ ...TYPE.bodySm, color:T.muted }}>Nothing stands out today.</div>
          )}
          {state.phase === "ready" && items.length > 0 && (
            <ul style={{ listStyle:"none", margin:0, padding:0, display:"grid", gap:8,
              gridTemplateColumns: isCompact ? "1fr" : "repeat(auto-fit, minmax(300px, 1fr))" }}>
              {items.slice(0, isCompact && !more ? 3 : items.length).map((it, i) => {
                const c = toneColor(T, it.tone);
                const link = it.project_id && onSelectProject;
                const chip = chipFor(it);
                const go = link ? () => onSelectProject(it.project_id) : undefined;
                return (
                  <li key={i} className={`aib-item${link ? " pmo-focusable" : ""}`} data-link={link ? "" : undefined} data-ai-briefing-item={it.tone || ""}
                    role={link ? "button" : undefined} tabIndex={link ? 0 : undefined} onClick={go}
                    onKeyDown={link ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } } : undefined}
                    title={link ? "Open the project" : undefined}
                    style={{ animationDelay:`${80 + i * 55}ms`, display:"flex", alignItems:"flex-start", gap:10, minWidth:0,
                      padding: isCompact ? "8px 10px" : "8px 11px", borderRadius:R.md, cursor: link ? "pointer" : "default",
                      background:`${c}${light ? "0C" : "10"}`, border:`1px solid ${c}${light ? "30" : "2A"}` }}
                    >
                    <span aria-hidden="true" style={{ width:8, height:8, borderRadius:"50%", background:c, marginTop:6, flexShrink:0,
                      boxShadow:`0 0 0 3px ${c}26` }} />
                    <span className="ai-sr">{TONE_WORD[it.tone] || "Note"}: </span>
                    <span style={{ flex:1, minWidth:0 }}>
                      <span style={{ display:"block", font:`500 13px/1.45 ${FONT.body}`, color:T.text, overflowWrap:"anywhere" }}>{it.text}</span>
                      {chip && <span style={{ display:"flex", flexWrap:"wrap", gap:6, marginTop:4 }}><SourceChip T={T} {...chip} max={200} /></span>}
                    </span>
                    {link && <ArrowUpRight size={14} color={T.muted} aria-hidden="true" style={{ marginTop:3, flexShrink:0 }} />}
                  </li>
                );
              })}
            </ul>
          )}
          {state.phase === "ready" && isCompact && items.length > 3 && (
            <Button T={T} size="sm" variant="ghost" icon={ChevronDown} onClick={() => setMore(v => !v)} full
              style={{ marginTop:8 }} data-ai-briefing-more="">{more ? "Show fewer" : `Show ${items.length - 3} more`}</Button>
          )}
          {state.phase === "ready" && (
            <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginTop:SP.sm, ...TYPE.caption, color:T.muted }}>
              {isCompact && <AiStatePill T={T} state={refreshing ? "working" : "unchecked"} label={refreshing ? "Refreshing" : "AI · not checked"} />}
              <span>Written by the assistant from the portal's own figures{[aiModelLabel(state.row?.model), fmtAiMs(state.row?.ms)].filter(Boolean).length ? " · " + [aiModelLabel(state.row?.model), fmtAiMs(state.row?.ms)].filter(Boolean).join(" · ") : ""}</span>
              {state.refreshError && !state.no && <span style={{ color:T.danger }}>Refresh failed: {state.refreshError}</span>}
            </div>
          )}
          {state.phase === "ready" && <ClaudeAway T={T} no={state.no} compact busy={refreshing} style={{ marginTop:SP.sm }}
            onRetry={() => load(true, "Claude")} onGemini={() => load(true, "Gemini")} />}
        </div>
      )}
    </section>
  );
}

export default TodaysBriefing;
