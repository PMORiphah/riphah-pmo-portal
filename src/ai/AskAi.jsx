// Assistant 2.0 (Super AI, preview only): how a Claude answer looks inside the
// portal assistant. Lazy chunk, loaded only when AI_ON. Presentation only: the
// panel (AskPanel.jsx) does the call, the history and the logging.
import { useState } from "react";
import { FileText, FolderOpen, Image as ImageIcon, Database, Copy, Check, Volume2, Square,
         ArrowUpRight, RotateCcw, CornerDownRight, AlertTriangle } from "lucide-react";
import { TYPE, SP, R, MOTION } from "../theme.js";
import { AiBadge, SourceChip, AiThinking, aiTokens, fmtAiMs, aiModelLabel } from "../aikit.jsx";
import { goldText, toast } from "../ds.jsx";
import { AssistantAvatar } from "../AssistantAvatar.jsx";
import { Markdown, plainText } from "./Markdown.jsx";
import { ClaudeAway, claudeAway } from "./ClaudeAway.jsx";

export const ASK_STEPS = ["Reading the portfolio", "Checking documents", "Writing"];

const SRC_ICON = { doc:FileText, project:FolderOpen, photo:ImageIcon, figure:Database };

/** Follow-up questions: the reply's own if it sent some, else built from what the answer was about. */
export function followUps(reply, isPM) {
  if (Array.isArray(reply?.followups) && reply.followups.length) return reply.followups.filter((x) => typeof x === "string").slice(0, 3);
  const p = (reply?.projects || [])[0];
  const docs = (reply?.sources || []).some((s) => s.kind === "doc");
  if (p?.name) {
    return [
      `What are the risks on ${p.name}?`,
      docs ? `What else do the documents of ${p.name} say?` : `What has been released on ${p.name}?`,
      `What changed recently on ${p.name}?`,
    ];
  }
  return isPM
    ? ["Which of my projects need attention?", "What is due in the next 30 days?", "Show recent site photos"]
    : ["Which projects need attention this week?", "Show this by campus", "What do the latest documents say?"];
}

function srcProps(s, on) {
  const Icon = SRC_ICON[s.kind] || FileText;
  const name = s.label || (s.kind === "photo" ? "Site photo" : s.kind === "project" ? "Project" : "Source");
  const click = s.kind === "doc" && s.attachment_id ? () => on.doc(s.attachment_id, s.page)
    : s.kind === "photo" ? () => on.gallery(s)
    : s.project_id ? () => on.project(s.project_id) : undefined;
  const title = s.kind === "doc" ? `Open ${name}${s.page ? `, page ${s.page}` : ""}`
    : s.kind === "photo" ? "Open the Gallery" : s.project_id ? `Open the project` : name;
  return { name, page: s.kind === "doc" ? s.page : undefined, icon:Icon, onClick:click, title, "data-ai-src-kind":s.kind };
}

/** Claude was away and the answer holds the portal's figures only: the same notice as elsewhere, and what the answer is. */
function figuresOnly(claude) {
  const no = claudeAway(claude && { ok:false, ...claude });
  return no && { ...no, reason:`${no.reason} The answer above holds the portal's own figures.`.trim() };
}

/** The assistant's answer: markdown, sources, projects, footnote, Listen / Copy, follow-ups. */
export function AiAnswer({ T, msg, id, speech, on, onFollow, onAgain, last, busy }) {
  const a = aiTokens(T);
  const ai = msg.ai || {};
  const [copied, setCopied] = useState(false);
  const talking = speech?.speakingId === id;
  const sources = (ai.sources || []).filter(Boolean);
  const projects = (ai.projects || []).filter((p) => p && p.id);
  const ms = ai.ms ?? ai.clientMs;

  const copy = async () => {
    const text = plainText(msg.content);
    try { await navigator.clipboard.writeText(text); }
    catch (_) {
      const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (__) { /* ignore */ } ta.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false), 1800);
    toast({ message:"Answer copied", tone:"success", duration:2200 });
  };

  const pill = (active) => ({ display:"inline-flex", alignItems:"center", gap:5, cursor:"pointer",
    background: active ? `${a.indigo}22` : "transparent", border:`1px solid ${active ? a.indigo + "66" : T.border}`,
    borderRadius:R.pill, padding:"3px 9px", color: active ? a.indigoInk : T.muted, transition:`all ${MOTION.fast}` });

  return (
    <div data-ai-answer="" style={{ minWidth:0 }}>
      <Markdown T={T} text={msg.content} compact />

      {projects.length > 0 && (
        <div data-ai-projects="" style={{ display:"flex", flexWrap:"wrap", gap:6, marginTop:SP.xs }}>
          {projects.slice(0, 6).map((p) => (
            <button key={p.id} type="button" onClick={() => on.project(p.id)} className="pmo-focusable ai-src"
              title={`Open ${p.name}`} data-ai-project={p.id}
              style={{ display:"inline-flex", alignItems:"center", gap:6, maxWidth:"100%", minWidth:0, cursor:"pointer",
                padding:"4px 10px 4px 8px", borderRadius:R.md, background:`${a.gold}${T.mode === "light" ? "12" : "14"}`,
                border:`1px solid ${a.gold}55`, color:T.text, font:`500 12px/1.35 ${TYPE.body.fontFamily}` }}>
              <FolderOpen size={12} color={a.goldInk} aria-hidden="true" style={{ flexShrink:0 }} />
              {p.code && p.code !== "-" && <span style={{ ...TYPE.mono, fontSize:10.5, color:T.muted, flexShrink:0 }}>{p.code}</span>}
              <span style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", minWidth:0, maxWidth:220 }}>{p.name}</span>
              <ArrowUpRight size={11} aria-hidden="true" style={{ color:a.goldInk, flexShrink:0 }} />
            </button>))}
        </div>
      )}

      {sources.length > 0 && (
        <div data-ai-sources="" style={{ display:"flex", flexWrap:"wrap", alignItems:"center", gap:6, marginTop:SP.sm, minWidth:0 }}>
          <span style={{ ...TYPE.label, color:T.muted, marginRight:2 }}>Sources</span>
          {sources.slice(0, 8).map((s, i) => <SourceChip key={i} T={T} max={180} {...srcProps(s, on)} />)}
        </div>
      )}

      <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", marginTop:SP.sm,
        paddingTop:SP.sm, borderTop:`1px solid ${T.border}` }}>
        <AiBadge T={T} label="AI answer" live={false} title="Written by the assistant from the portal's data. Check the sources before quoting a figure." />
        <span data-ai-foot="" style={{ ...TYPE.caption, color:T.dim, fontVariantNumeric:"tabular-nums" }}>
          {[aiModelLabel(ai.model), fmtAiMs(ms)].filter(Boolean).join(" · ")}
        </span>
        <span style={{ flex:1 }} />
        {speech?.supported && (
          <button type="button" onClick={() => speech.speak(id, msg.content)} className="pmo-focusable pmo-btn"
            aria-label={talking ? "Stop reading" : "Read this answer aloud"} title={talking ? "Stop" : "Listen"} style={pill(talking)}>
            {talking ? <Square size={9} fill="currentColor" /> : <Volume2 size={11} />}
            <span style={{ ...TYPE.caption, color:"inherit" }}>{talking ? "Stop" : "Listen"}</span>
          </button>
        )}
        <button type="button" onClick={copy} className="pmo-focusable pmo-btn" data-ai-copy=""
          aria-label="Copy this answer" title="Copy" style={pill(copied)}>
          {copied ? <Check size={11} /> : <Copy size={11} />}
          <span style={{ ...TYPE.caption, color:"inherit" }}>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>

      <ClaudeAway T={T} no={figuresOnly(ai.claude)} compact style={{ marginTop:SP.sm }}
        {...(last && !busy && onAgain ? { onRetry:() => onAgain(), onGemini:() => onAgain(true) } : {})} />

      {last && !busy && onFollow && (
        <div data-ai-followups="" style={{ display:"flex", flexDirection:"column", gap:5, marginTop:SP.sm }}>
          {followUps(ai.reply || ai, ai.isPM).map((f) => (
            <button key={f} type="button" onClick={() => onFollow(f)} className="pmo-focusable ai-src"
              style={{ display:"flex", alignItems:"center", gap:7, textAlign:"left", cursor:"pointer",
                padding:"6px 10px", borderRadius:R.md, background:"transparent",
                border:`1px dashed ${a.indigo}66`, color:T.textSoft, font:`500 12.5px/1.4 ${TYPE.body.fontFamily}` }}>
              <CornerDownRight size={12} color={a.indigoInk} aria-hidden="true" style={{ flexShrink:0 }} />
              <span style={{ minWidth:0 }}>{f}</span>
            </button>))}
        </div>
      )}
    </div>
  );
}

/** While Claude works (or Gemini, asked this once): the face thinking beside AiThinking with the three steps and a live timer. */
export function AiAskThinking({ T, startedAt, step, onCancel, gemini }) {
  return (
    <div className="ask-in" style={{ display:"flex", alignItems:"flex-start", gap:4, minWidth:0 }}>
      <div style={{ width:54, height:54, flexShrink:0, display:"grid", placeItems:"center", overflow:"visible" }}>
        <AssistantAvatar T={T} size={62} boxScale={1.1} track={false} state="thinking" />
      </div>
      <AiThinking T={T} label={gemini ? "Gemini is thinking" : "Claude is thinking"} startedAt={startedAt} steps={ASK_STEPS} step={step}
        onCancel={onCancel} compact lines={2} style={{ flex:1, minWidth:0 }} data-ai-ask-thinking="" />
    </div>
  );
}

/** A calm failure: Claude gave no answer (Try again, Use Gemini), or anything else (Try again). */
export function AiAskError({ T, error, onAgain }) {
  const no = claudeAway(error);
  if (no) return <div className="ask-in"><ClaudeAway T={T} no={no} onRetry={() => onAgain()} onGemini={() => onAgain(true)} /></div>;
  return (
    <div className="ask-in" role="alert" data-ai-ask-error=""
      style={{ display:"flex", gap:10, alignItems:"flex-start", padding:`${SP.md}px ${SP.md}px`, borderRadius:R.lg,
        background:`${T.warning}12`, border:`1px solid ${T.warning}40` }}>
      <AlertTriangle size={15} color={T.textOf ? T.textOf(T.warning) : T.warning} style={{ flexShrink:0, marginTop:2 }} />
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontSize:13, fontWeight:600, color:T.text, marginBottom:2 }}>The assistant could not answer this time</div>
        <div style={{ fontSize:12.5, color:T.textSoft, lineHeight:1.55 }}>{error.message}</div>
        <button type="button" onClick={() => onAgain()} className="pmo-focusable pmo-btn" data-ai-retry=""
          style={{ marginTop:SP.sm, display:"inline-flex", alignItems:"center", gap:6, cursor:"pointer",
            padding:"6px 12px", borderRadius:R.sm, background:"transparent", border:`1px solid ${T.borderStrong || T.border}`,
            color:goldText(T), fontWeight:600, fontSize:12.5 }}>
          <RotateCcw size={12} /> Try again
        </button>
      </div>
    </div>
  );
}

/** "Claude" mark beside the panel title. */
export function AiHeadBadge({ T }) {
  return <AiBadge T={T} label="Claude" title="Answers are written by Claude from the portal's data" />;
}
