import { useState, useRef, useEffect } from "react";
import { Sparkles, Check, X, RotateCcw, AlertTriangle, Copy, ChevronDown } from "lucide-react";
import { TYPE, R, MOTION } from "../theme.js";
import { AssistantAvatar } from "../AssistantAvatar.jsx";
import { AiBadge, AiStatePill, aiTokens, fmtAiMs, aiModelLabel } from "../aikit.jsx";
import { aiCall } from "../aiApi.js";
import { ClaudeAway, claudeAway } from "./ClaudeAway.jsx";

/* ═══════════════════════════════════════════════════════════════════════════
   DRAFT WITH AI (Super AI, preview only; PMO only, never the Head PMO)

   One button + one panel, modelled on EnhanceAI: the PMO presses "Draft reply" (or "Draft the summary",
   "Draft message", "Draft from project", "Suggest a risk"); the assistant (edge function `ai`, action
   `draft`) writes a draft; the PMO sees the avatar thinking with a live timer, then the draft labelled
   "AI draft · not checked" with Use this · Keep mine · Try again. Use this puts the text into the form
   (Undo for 10 s). Nothing is sent or saved here: only the form's own Save / Send / Post does that.

   Callers render it only under `AI_ON && canEditPmo(session)`, lazily (React.lazy), so production never
   loads it. `onApply(text)` fills the form and may return a function that restores what was there (Undo)
   or { undo, note } where note says what was filled ("Filled title, description and category").
   With `fields`, onApply(text, parsed, { pickOption }) also gets the "Label: value" lines parsed.
   ═══════════════════════════════════════════════════════════════════════════ */

const WORKING = {
  monthly_summary: "Drafting the summary",
  ask_update: "Drafting the message",
  reply: "Drafting a reply",
  lesson: "Drafting a lesson from the project",
  risk: "Looking for a risk",
};

/** "Title: …\nDescription: …" → { title, description }. Lines without a known label continue the previous
 *  field. Keys: { field: ["Label", "Other label"] }. Only fields that parse are returned (never empty strings). */
export function parseLabelled(text, keys) {
  const map = [];
  for (const [field, labels] of Object.entries(keys)) for (const l of labels) map.push([l.toLowerCase(), field]);
  map.sort((a, b) => b[0].length - a[0].length);
  const out = {}; let cur = null;
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.replace(/^\s*(?:[-*•]\s*|\d+[.)]\s*)?/, "").replace(/\*\*/g, "");
    const m = line.match(/^\s*([A-Za-z][A-Za-z /&()-]{1,40}?)\s*[:：]\s*(.*)$/);
    const hit = m && map.find(([l]) => m[1].trim().toLowerCase() === l);
    if (hit) { cur = hit[1]; out[cur] = (out[cur] ? out[cur] + "\n" : "") + m[2].trim(); continue; }
    if (cur && line.trim()) out[cur] = (out[cur] ? out[cur] + "\n" : "") + line.trim();
  }
  for (const k of Object.keys(out)) { out[k] = out[k].trim(); if (!out[k]) delete out[k]; }
  return out;
}

/** Match free text ("Vendor / contractor", "high") to one of a select's keys, by key or label. */
export function pickOption(value, options) {
  const v = String(value || "").toLowerCase().replace(/[^a-z]/g, "");
  if (!v) return null;
  for (const [k, label] of Object.entries(options)) {
    const l = String(label?.label ?? label).toLowerCase().replace(/[^a-z]/g, "");
    if (v === k || v === l) return k;
  }
  for (const [k, label] of Object.entries(options)) {
    const l = String(label?.label ?? label).toLowerCase().replace(/[^a-z]/g, "");
    if (v.startsWith(k) || l.startsWith(v) || v.startsWith(l)) return k;
  }
  return null;
}

// Structured fields from the reply (draft kind risk returns `fields`), kept to the form's own keys, non-empty only.
const ownFields = (f, fields) => f && typeof f === "object" && fields
  ? Object.fromEntries(Object.entries(f).filter(([k, v]) => k in fields && v != null && String(v).trim() !== "").map(([k, v]) => [k, String(v).trim()]))
  : {};

export default function DraftAI({ T, supa, token, kind, label, projectId, pastProjectId, context, onApply, fields,
  disabled, disabledReason, saveHint = "Nothing is sent or saved until you press Save.", copyOnly = false, align = "left", style }) {
  const [st, setSt] = useState(null);        // null | {phase:"work", t0} | {phase:"done", text, ms, model} | {phase:"error", msg, no}
  const [now, setNow] = useState(0);
  const [undo, setUndo] = useState(null);    // { fn, note } after Use this, for 10 s
  const [copied, setCopied] = useState(false);
  const ctl = useRef(null), undoT = useRef(null);
  const a = aiTokens(T);
  const working = st?.phase === "work";

  useEffect(() => { if (!working) return; const id = setInterval(() => setNow(performance.now()), 100); return () => clearInterval(id); }, [working]);
  useEffect(() => () => { ctl.current?.abort(); clearTimeout(undoT.current); }, []);

  const run = async (gemini) => {
    ctl.current?.abort();
    const c = new AbortController(); ctl.current = c;
    const t0 = performance.now(); setNow(t0); setUndo(null); setCopied(false);
    setSt({ phase: "work", t0 });
    try {
      const body = { kind };
      if (projectId) body.project_id = projectId;
      if (pastProjectId) body.past_project_id = pastProjectId;
      const ctx = typeof context === "function" ? context() : context;
      if (ctx) body.context = ctx;
      if (gemini) body.gemini = true;
      const r = await aiCall(supa, token, "draft", body, { signal: c.signal });
      if (c.signal.aborted) return;
      const text = String(r.text || "").trim();
      if (!text) throw new Error("The assistant returned an empty draft.");
      setSt({ phase: "done", text, ms: r.ms || Math.round(performance.now() - t0), model: r.model, fields: r.fields });
    } catch (e) {
      if (c.signal.aborted) return;
      const m = String(e?.message || e || "");
      setSt({ phase: "error", no: claudeAway(e), msg: /^HTTP \d+$|fetch|network/i.test(m) || !m ? "The assistant could not write a draft right now." : m });
    }
  };
  const cancel = () => { ctl.current?.abort(); setSt(null); };
  const use = () => {
    // With `fields` ({ title: ["Title"], … }) the caller also gets the labelled lines parsed, and pickOption
    // to match a parsed value to a select's options; it fills only what parsed.
    const r = onApply?.(st.text, fields ? { ...parseLabelled(st.text, fields), ...ownFields(st.fields, fields) } : null, { pickOption });
    const fn = typeof r === "function" ? r : r?.undo;
    const note = (r && typeof r === "object" && r.note) || "Draft in place. Check it before you save.";
    setSt(null);
    setUndo({ fn, note });
    clearTimeout(undoT.current); undoT.current = setTimeout(() => setUndo(null), 10000);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(st.text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* no clipboard */ }
  };
  const secs = working ? Math.max(0, (now - st.t0) / 1000) : 0;
  const ink = a.indigoInk;

  return (
    <div data-draft-ai={kind} style={{ minWidth: 0, ...style }}>
      <style>{`
        @keyframes drRise { from { opacity: 0; transform: translateY(-4px) } to { opacity: 1; transform: none } }
        .dr-btn { transition: transform ${MOTION.fast}, box-shadow ${MOTION.fast} }
        .dr-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 16px -8px ${a.indigo} }
        .dr-panel { animation: drRise 260ms cubic-bezier(.2,.7,.2,1) both }
        .dr-chip { transition: transform ${MOTION.fast}, border-color ${MOTION.fast} }
        .dr-chip:hover:not(:disabled) { transform: translateY(-1px) }
        @media (prefers-reduced-motion: reduce) { .dr-panel { animation: none !important } .dr-btn:hover, .dr-chip:hover { transform: none !important } }
      `}</style>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: align === "right" ? "flex-end" : "flex-start" }}>
        <button type="button" onClick={() => run()} disabled={working || disabled} data-draft-btn={kind}
          className="pmo-focusable dr-btn" title={disabled && !working ? disabledReason : working ? "Drafting: Cancel stops it" : "Draft with the PMO assistant"}
          aria-label={working ? "Drafting" : `${label} with the assistant`}
          style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 12px 5px 9px", borderRadius: R.pill,
            cursor: disabled || working ? "default" : "pointer", opacity: disabled && !working ? 0.55 : working ? 0.8 : 1,
            border: `1px solid transparent`,
            background: `linear-gradient(${T.surface}, ${T.surface}) padding-box, linear-gradient(120deg, ${a.gold}${T.mode === "light" ? "1F" : "24"}, ${a.indigo}${T.mode === "light" ? "1A" : "26"}) padding-box, ${a.edge} border-box`,
            color: T.text, ...TYPE.caption, fontSize: 12, fontWeight: 700, fontFamily: TYPE.body.fontFamily, whiteSpace: "nowrap" }}>
          <Sparkles size={13} color={a.goldInk} />{working ? "Drafting…" : label}
        </button>
        {disabled && !working && disabledReason && <span style={{ ...TYPE.caption, fontSize: 11, color: T.muted }}>{disabledReason}</span>}
        {undo && !st && (
          <span data-draft-undo="" style={{ display: "inline-flex", alignItems: "center", gap: 8, ...TYPE.caption, color: T.textOf ? T.textOf(T.positive) : T.positive }}>
            <Check size={13} /> {undo.note}
            {undo.fn && <button type="button" onClick={() => { undo.fn(); setUndo(null); }} className="pmo-focusable" data-draft-undo-btn=""
              style={{ display: "inline-flex", alignItems: "center", gap: 4, border: "none", background: "none", padding: 0, cursor: "pointer", color: ink, fontWeight: 700, ...TYPE.caption, fontFamily: TYPE.body.fontFamily }}>
              <RotateCcw size={12} /> Undo</button>}
          </span>
        )}
      </div>

      {st && (
        <div className="dr-panel" data-draft-panel={st.phase} role="region" aria-label="Draft by the assistant" aria-live="polite" aria-busy={working}
          style={{ marginTop: 8, borderRadius: R.lg, overflow: "hidden", border: "1px solid transparent", textAlign: "left",
            background: `${a.wash} padding-box, linear-gradient(${T.surface}, ${T.surface}) padding-box, ${a.edge} border-box`,
            boxShadow: `0 14px 34px -22px ${a.indigo}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px 6px 6px" }}>
            <div style={{ width: 46, height: 46, flexShrink: 0, display: "grid", placeItems: "center", overflow: "visible" }}>
              <AssistantAvatar T={T} size={30} track={false} boxScale={1.5} state={working ? "thinking" : st.phase === "error" ? "error" : "success"} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", ...TYPE.caption, fontWeight: 800, color: T.text }}>
                <AiBadge T={T} live={working} />
                {working ? <span>{WORKING[kind] || "Drafting"}<span className="ai-dots" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span></span>
                  : st.phase === "done" ? <span>Here is a draft</span> : <span>Could not write a draft</span>}
                {st.phase === "done" && <AiStatePill T={T} state="unchecked" label="AI draft · not checked" />}
              </div>
              <div data-draft-time="" style={{ ...TYPE.caption, fontSize: 10.5, color: T.muted, fontVariantNumeric: "tabular-nums", marginTop: 2 }}>
                {working ? `PMO assistant · ${secs.toFixed(1)} s`
                  : st.phase === "done" ? [aiModelLabel(st.model), fmtAiMs(st.ms)].filter(Boolean).join(" · ") + ` · ${saveHint}`
                  : "Nothing was changed"}
              </div>
            </div>
            {working && <button type="button" onClick={cancel} className="pmo-focusable" data-draft-cancel=""
              style={{ border: `1px solid ${T.border}`, background: T.card, color: T.muted, borderRadius: R.sm, padding: "4px 10px", cursor: "pointer", ...TYPE.caption, fontWeight: 700, fontFamily: TYPE.body.fontFamily }}>Cancel</button>}
          </div>

          {working && (
            <div aria-hidden="true" style={{ padding: "0 12px 12px", display: "flex", flexDirection: "column", gap: 7, "--ai-gold": a.gold, "--ai-indigo": a.indigo, "--ai-shine": a.shine }}>
              {[92, 78, 60].map((w, i) => (
                <span key={i} className="ai-shim" style={{ display: "block", height: 9, width: `${w}%`, borderRadius: 99,
                  background: T.mode === "light" ? "#E9EEF6" : "rgba(255,255,255,0.06)" }}><i style={{ animationDelay: `${i * 0.18}s` }} /></span>
              ))}
            </div>
          )}

          {st.phase === "error" && (
            <div style={{ padding: "0 12px 12px" }}>
              {st.no ? <ClaudeAway T={T} no={st.no} onRetry={() => run()} onGemini={() => run(true)} />
                : <div role="alert" style={{ display: "flex", gap: 8, ...TYPE.caption, color: T.textSoft }}><AlertTriangle size={13} color={T.warning} style={{ flexShrink: 0, marginTop: 2 }} />{st.msg}</div>}
              <div style={{ display: "flex", gap: 6, marginTop: 10, justifyContent: "flex-end" }}>
                <PanelBtn T={T} onClick={() => setSt(null)}>Close</PanelBtn>
                {!st.no && <PanelBtn T={T} primary onClick={() => run()} attr={{ "data-draft-retry": "" }}><RotateCcw size={12} /> Try again</PanelBtn>}
              </div>
            </div>
          )}

          {st.phase === "done" && (
            <div style={{ padding: "0 12px 12px" }}>
              <ScrollText T={T}>{st.text}</ScrollText>
              <div style={{ display: "flex", gap: 6, marginTop: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
                <PanelBtn T={T} onClick={() => run()} attr={{ "data-draft-retry": "" }}><RotateCcw size={12} /> Try again</PanelBtn>
                {copyOnly ? <>
                  <PanelBtn T={T} onClick={() => setSt(null)} attr={{ "data-draft-keep": "" }}><X size={12} /> Close</PanelBtn>
                  <PanelBtn T={T} primary onClick={copy} attr={{ "data-draft-copy": "" }}>{copied ? <Check size={12} /> : <Copy size={12} />} {copied ? "Copied" : "Copy"}</PanelBtn>
                </> : <>
                  <PanelBtn T={T} onClick={() => setSt(null)} attr={{ "data-draft-keep": "" }}><X size={12} /> Keep mine</PanelBtn>
                  <PanelBtn T={T} primary onClick={use} attr={{ "data-draft-use": "" }}><Check size={12} /> Use this</PanelBtn>
                </>}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// The draft text: scrolls inside its box; while more text is below, the bottom fades and says so.
function ScrollText({ T, children }) {
  const ref = useRef(null);
  const [more, setMore] = useState(false);
  const check = () => { const el = ref.current; if (el) setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4); };
  useEffect(() => { check(); }, [children]);   // eslint-disable-line react-hooks/exhaustive-deps
  const fade = "linear-gradient(to bottom, #000 calc(100% - 44px), transparent)";
  return (
    <div style={{ position: "relative" }}>
      <div ref={ref} onScroll={check} data-draft-result="" data-more={more ? "" : undefined} tabIndex={more ? 0 : undefined}
        style={{ ...TYPE.bodySm, color: T.text, whiteSpace: "pre-wrap", overflowWrap: "anywhere", lineHeight: 1.55, padding: "8px 10px", borderRadius: R.md,
          background: T.mode === "dark" ? "rgba(255,255,255,0.04)" : T.card, border: `1px solid ${T.border}`, maxHeight: 240, overflow: "auto",
          WebkitMaskImage: more ? fade : "none", maskImage: more ? fade : "none" }}>{children}</div>
      {more && <span aria-hidden="true" style={{ position: "absolute", right: 10, bottom: 6, display: "inline-flex", alignItems: "center", gap: 3,
        ...TYPE.caption, fontSize: 10.5, fontWeight: 700, color: T.muted, pointerEvents: "none" }}><ChevronDown size={12} /> More below</span>}
    </div>
  );
}

function PanelBtn({ T, primary, onClick, children, disabled, attr = {} }) {
  const a = aiTokens(T);
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="pmo-focusable dr-chip" {...attr}
      style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "6px 12px", borderRadius: R.md, cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.5 : 1,
        border: `1px solid ${primary ? a.gold : T.border}`, background: primary ? `linear-gradient(135deg, ${a.gold}, ${T.goldDeep || a.gold})` : T.card,
        color: primary ? "#0B2740" : T.textSoft, ...TYPE.caption, fontWeight: 800, fontFamily: TYPE.body.fontFamily }}>{children}</button>
  );
}
