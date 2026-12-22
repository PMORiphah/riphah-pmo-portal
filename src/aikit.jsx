// ─────────────────────────────────────────────────────────────────────────────
//  PMO PORTAL — AI DESIGN KIT (Wave 3, Dec 2026)
// ─────────────────────────────────────────────────────────────────────────────
//  One look for every AI surface the portal will get (Claude features): readings
//  of documents, suggestions, briefs. Presentation only: no fetches, no writes.
//  The caller passes the data and the handlers (Confirm, Accept …) and decides
//  who sees which control (e.g. canEditPmo(session) for Confirm).
//
//  AI identity: a gold "AI" mark and a soft gold → indigo edge. Gold = the PMO's
//  accent, indigo (T.violet) = "made by the assistant". The edge never carries
//  meaning alone: a text pill always says "AI reading · not checked" or
//  "Checked by PMO".
//
//  Components: AiBadge, AiStatePill, AiCard, SourceChip, AiThinking,
//  AiSuggestion, BriefCard, AiEmpty (+ helpers aiStamp, fmtAiMs).
//  Rules (same as ds.jsx): theme tokens only (T.*), transform/opacity motion,
//  calm under prefers-reduced-motion, every data-* prop passed through.
// ─────────────────────────────────────────────────────────────────────────────
import { useState, useEffect, useRef, useId } from "react";
import { Sparkles, Check, ShieldCheck, Hourglass, FileText, ExternalLink, X, RotateCcw, AlertTriangle,
  CircleHelp, ArrowRight, Undo2, Cpu, Clock } from "lucide-react";
import { TYPE, SP, R, MOTION, FONT } from "./theme.js";
import { dataProps, Button } from "./ui.jsx";
import { brandSerif } from "./brandSerif.js";
import { goldText, hueText, fmtDMY } from "./ds.jsx";

// ─── CSS (once) ──────────────────────────────────────────────────────────────
let cssDone = false;
function injectAiCss() {
  if (cssDone || typeof document === "undefined") return;
  cssDone = true;
  const s = document.createElement("style");
  s.setAttribute("data-pmo-aikit", "");
  s.textContent = `
  @keyframes aiRise { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:none; } }
  @keyframes aiSweep { 0% { transform:translateX(-100%); } 100% { transform:translateX(100%); } }
  @keyframes aiEdge { 0%,100% { opacity:.35; } 50% { opacity:.9; } }
  @keyframes aiSpark { 0%,100% { opacity:.55; transform:scale(.88) rotate(0deg); } 50% { opacity:1; transform:scale(1) rotate(12deg); } }
  @keyframes aiDot { 0%,80%,100% { opacity:.3; transform:translateY(0) scale(.8); } 40% { opacity:1; transform:translateY(-3px) scale(1.1); } }
  .ai-rise { animation: aiRise .5s cubic-bezier(.2,.7,.2,1) both; }
  .ai-card { position:relative; transition: transform ${MOTION.fast}, box-shadow ${MOTION.fast}; }
  .ai-card[data-hover]:hover { transform: translateY(-1px); }
  .ai-card .ai-edge-run { position:absolute; left:0; right:0; top:0; height:1px; overflow:hidden; border-radius:inherit; pointer-events:none; }
  .ai-card .ai-edge-run > i { position:absolute; inset:0; transform:translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, var(--ai-gold) 45%, var(--ai-indigo) 60%, transparent 100%);
    animation: aiSweep 5.5s cubic-bezier(.45,0,.25,1) infinite; animation-delay: 1.2s; }
  .ai-glow { animation: aiEdge 4.2s ease-in-out infinite; }
  .ai-spark { transform-origin: 50% 50%; animation: aiSpark 3.6s ease-in-out infinite; }
  .ai-shim { position:relative; overflow:hidden; }
  .ai-shim > i { position:absolute; inset:0; transform:translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, var(--ai-shine, rgba(255,255,255,.22)) 30%,
      var(--ai-sweep, rgba(224,169,74,.45)) 50%, var(--ai-shine, rgba(255,255,255,.22)) 70%, transparent 100%);
    animation: aiSweep 1.6s ease-in-out infinite; }
  /* three round gold dots that bounce in turn (the old text periods moved 2 px and read as still) */
  .ai-dots { display:inline-flex; align-items:center; gap:2px; margin-left:3px; vertical-align:middle; }
  .ai-dots > span { display:inline-block; width:4px; height:4px; border-radius:50%; overflow:hidden;
    font-size:0; line-height:0; color:transparent; background: var(--ai-gold, currentColor);
    animation: aiDot 1.2s ease-in-out infinite; }
  .ai-dots > span:nth-child(2) { animation-delay: .15s; } .ai-dots > span:nth-child(3) { animation-delay: .3s; }
  .ai-src { transition: background ${MOTION.fast}, border-color ${MOTION.fast}, transform ${MOTION.fast}; }
  .ai-src:hover { transform: translateY(-1px); }
  .ai-sugg { transition: opacity ${MOTION.base}, transform ${MOTION.base}; }
  .ai-sugg[data-state="dismissed"] { opacity:.62; }
  .ai-sr { position:absolute !important; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; border:0; }
  @media (prefers-reduced-motion: reduce) {
    .ai-rise, .ai-glow, .ai-spark, .ai-dots > span { animation:none !important; }
    .ai-card .ai-edge-run > i, .ai-shim > i { animation:none !important; opacity:0; }
    .ai-card[data-hover]:hover, .ai-src:hover { transform:none; }
  }`;
  document.head.appendChild(s);
}

// ─── TOKENS / HELPERS ────────────────────────────────────────────────────────
const isLight = (T) => T && T.mode === "light";
/** The kit's two accents, resolved from the theme (so optional themes recolour them). */
export function aiTokens(T) {
  const gold = T.gold, indigo = T.violet || T.blueBright;
  return {
    gold, indigo,
    goldInk: goldText(T),                       // gold as text (goldDeep on light)
    indigoInk: hueText(T, indigo),              // indigo as text (AA on light)
    edge: `linear-gradient(135deg, ${gold}${isLight(T) ? "B3" : "99"} 0%, ${indigo}${isLight(T) ? "99" : "80"} 55%, ${T.border} 100%)`,
    wash: `radial-gradient(520px 180px at 0% 0%, ${gold}${isLight(T) ? "12" : "14"}, transparent 70%), radial-gradient(420px 180px at 100% 100%, ${indigo}${isLight(T) ? "10" : "16"}, transparent 70%)`,
    shine: isLight(T) ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.22)",
    sweep: `${gold}${isLight(T) ? "59" : "6B"}`,         // the gold heart of the thinking shimmer
  };
}
const cssVars = (T) => { const a = aiTokens(T); return { "--ai-gold":a.gold, "--ai-indigo":a.indigo, "--ai-shine":a.shine, "--ai-sweep":a.sweep }; };

/** Model id → the name shown on every AI surface: "claude-opus-5-5" → "Claude Opus 5.5",
 *  "gemini-3.5-flash-lite (key 2)" → "Gemini 3.5 Flash Lite", "code" → "Portal figures", "cache" → "Saved reading". */
export function aiModelLabel(model) {
  const m = String(model || "").trim();
  if (!m) return "";
  if (/^code$/i.test(m)) return "Portal figures";
  if (/^cache$/i.test(m)) return "Saved reading";
  const base = m.replace(/\s*\(key \d+\)\s*$/i, "").replace(/^(ai-\d+|rules-\d+):/i, "");
  if (!/^(claude|gemini|gpt|openai)/i.test(base)) return m;
  return base.replace(/^openai\//i, "").replace(/-(\d+)-(\d+)(?=-|$)/, " $1.$2").replace(/-/g, " ")
    .replace(/\b([a-z])/g, (x) => x.toUpperCase()).replace(/\bGpt\b/, "GPT").replace(/\bOss\b/, "OSS");
}

/** 2400 → "2.4 s", 72000 → "1 min 12 s". Strings pass through. */
export function fmtAiMs(ms) {
  if (ms === null || ms === undefined || ms === "") return "";
  if (typeof ms === "string") return ms;
  const s = ms / 1000;
  if (s < 60) return `${s < 10 ? s.toFixed(1) : Math.round(s)} s`;
  const m = Math.floor(s / 60);
  return `${m} min ${Math.round(s - m * 60)} s`;
}
const pad2 = (n) => String(n).padStart(2, "0");
/** ISO timestamp / Date → "21 Dec 2026, 14:05" in PKT (the portal's clock). */
export function aiStamp(at) {
  if (!at) return "";
  const d = at instanceof Date ? at : new Date(at);
  if (isNaN(d)) return String(at);
  const p = new Date(d.getTime() + 5 * 3600 * 1000);          // PKT = UTC+5, no DST
  const iso = `${p.getUTCFullYear()}-${pad2(p.getUTCMonth() + 1)}-${pad2(p.getUTCDate())}`;
  return `${fmtDMY(iso)}, ${pad2(p.getUTCHours())}:${pad2(p.getUTCMinutes())}`;
}

// ─── AI BADGE ────────────────────────────────────────────────────────────────
// Small gold "AI" mark with a sparkle. `label` may say more ("AI reading").
// `onDark` for navy bands. Decorative sparkle; the text is what screen readers read.
export function AiBadge({ T, label = "AI", size = "sm", onDark = false, title, live = true, style, ...rest }) {
  injectAiCss();
  const a = aiTokens(T);
  const sm = size === "sm";
  const fg = onDark ? a.gold : a.goldInk;
  return (
    <span {...dataProps(rest)} data-ai-badge="" title={title || "Made by the PMO assistant (AI)"}
      style={{ display:"inline-flex", alignItems:"center", gap: sm ? 3 : 4, flexShrink:0,
        padding: sm ? "1px 6px 1px 4px" : "3px 9px 3px 6px", borderRadius:R.pill,
        font:`700 ${sm ? 10 : 11.5}px/1.4 ${FONT.body}`, letterSpacing:"0.06em", color:fg,
        background: onDark ? "rgba(224,169,74,0.16)" : `${a.gold}${isLight(T) ? "1C" : "1F"}`,
        border:`1px solid ${a.gold}${onDark ? "55" : isLight(T) ? "66" : "4D"}`, whiteSpace:"nowrap", ...style }}>
      <Sparkles size={sm ? 10 : 12} strokeWidth={2.4} aria-hidden="true" className={live ? "ai-spark" : undefined} />
      <span>{label}</span>
    </span>
  );
}

// ─── STATE PILL ──────────────────────────────────────────────────────────────
// state: "unchecked" (default) | "checked" | "working" | "error" | "stale".
const STATE_TEXT = {
  unchecked: "AI reading · not checked",
  checked:   "Checked by PMO",
  working:   "Reading…",
  error:     "Could not read",
  stale:     "AI reading · out of date",
};
export function AiStatePill({ T, state = "unchecked", label, checkedBy, checkedAt, style, ...rest }) {
  const tone = state === "checked" ? T.positive : state === "error" ? T.danger : state === "working" ? (T.violet || T.blueBright) : T.warning;
  const Icon = state === "checked" ? ShieldCheck : state === "error" ? AlertTriangle : state === "working" ? Sparkles : Hourglass;
  const text = label || STATE_TEXT[state] || STATE_TEXT.unchecked;
  const tip = state === "checked" && (checkedBy || checkedAt)
    ? `Checked${checkedBy ? ` by ${checkedBy}` : ""}${checkedAt ? ` on ${aiStamp(checkedAt)}` : ""}`
    : state === "unchecked" ? "Read by the assistant. The PMO has not confirmed it yet: treat figures as a draft." : undefined;
  return (
    <span {...dataProps(rest)} data-ai-state={state} title={tip}
      style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"3px 9px", borderRadius:R.pill, whiteSpace:"nowrap",
        font:`600 11px/1.35 ${FONT.body}`, color:hueText(T, tone),
        background:`${tone}${isLight(T) ? "17" : "1F"}`, border:`1px solid ${tone}${isLight(T) ? "4D" : "40"}`, ...style }}>
      <Icon size={11.5} strokeWidth={2.2} aria-hidden="true" />{text}
    </span>
  );
}

// ─── SOURCE CHIP ─────────────────────────────────────────────────────────────
// A cited document: name + page. `href` → a link (new tab), else `onClick` → a
// button, else a plain label. Long names are cut in the middle of the chip, not
// the page number.
export function SourceChip({ T, name, page, href, onClick, icon:Icon = FileText, title, max = 220, style, ...rest }) {
  injectAiCss();
  const a = aiTokens(T);
  const pageText = page === undefined || page === null || page === "" ? null : (typeof page === "number" ? `p. ${page}` : String(page));
  const Tag = href ? "a" : onClick ? "button" : "span";
  const interactive = !!(href || onClick);
  const label = `Source: ${name}${pageText ? `, ${pageText}` : ""}`;
  return (
    <Tag {...dataProps(rest)} data-ai-source=""
      href={href || undefined} target={href ? "_blank" : undefined} rel={href ? "noopener noreferrer" : undefined}
      type={onClick && !href ? "button" : undefined} onClick={onClick}
      title={title || label} aria-label={interactive ? `${label}${href ? " (opens in a new tab)" : ""}` : undefined}
      className={`ai-src${interactive ? " pmo-focusable" : ""}`}
      style={{ display:"inline-flex", alignItems:"center", gap:6, maxWidth:"100%", minWidth:0,
        padding:"3px 9px 3px 7px", borderRadius:R.pill, textDecoration:"none", cursor: interactive ? "pointer" : "default",
        font:`500 11.5px/1.4 ${FONT.body}`, color:T.textSoft || T.text,
        background: T.surfaceRaised, border:`1px solid ${T.borderStrong || T.border}`, ...style }}>
      <Icon size={12} color={a.indigoInk} strokeWidth={2} aria-hidden="true" style={{ flexShrink:0 }} />
      <span style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", maxWidth:max, minWidth:0 }}>{name}</span>
      {pageText && <span style={{ flexShrink:0, ...TYPE.mono, fontSize:10.5, color:T.muted, paddingLeft:6, borderLeft:`1px solid ${T.border}` }}>{pageText}</span>}
      {href && <ExternalLink size={11} aria-hidden="true" style={{ flexShrink:0, color:T.muted }} />}
    </Tag>
  );
}

/** A wrapping row of SourceChips with a small "Sources" label. sources=[{name,page,href,onClick}]. */
export function SourceRow({ T, sources, label = "Sources", style }) {
  const list = (sources || []).filter(Boolean);
  if (!list.length) return null;
  return (
    <div style={{ display:"flex", flexWrap:"wrap", alignItems:"center", gap:6, minWidth:0, ...style }}>
      <span style={{ ...TYPE.label, color:T.muted, marginRight:2 }}>{label}</span>
      {list.map((s, i) => <SourceChip key={`${s.name}-${s.page ?? ""}-${i}`} T={T} {...s} />)}
    </div>
  );
}

// ─── AI CARD ─────────────────────────────────────────────────────────────────
// A calm glass card with a soft gold → indigo edge. Header: AI badge, kicker,
// Fraunces title, state pill. Body: children. Sources row. Footer: model + time
// (+ when) on the left; Confirm / Unconfirm (PMO) and other actions on the right.
//   state: "unchecked" | "checked" | "working" | "error" | "stale"
//   canConfirm: show Confirm/Unconfirm (caller decides, e.g. canEditPmo(session))
//   confirmSlot: replace the default Confirm/Unconfirm buttons with your own node
export function AiCard({ T, title, kicker, icon:Icon = Sparkles, state = "unchecked", stateLabel, checkedBy, checkedAt,
  model, ms, at, sources, children, canConfirm = false, onConfirm, onUnconfirm, onRedo, redoLabel = "Read again",
  busy = false, confirmSlot, actions, footerNote, compact = false, hover = false, headerRight, style, ...rest }) {
  injectAiCss();
  const a = aiTokens(T);
  const titleId = useId();
  const pad = compact ? SP.md : SP.lg;
  const checked = state === "checked";
  const meta = [aiModelLabel(model), fmtAiMs(ms), aiStamp(at)].filter(Boolean);
  const confirmBtns = confirmSlot !== undefined ? confirmSlot : canConfirm && (checked
    ? (onUnconfirm && <Button T={T} size="sm" variant="ghost" icon={RotateCcw} onClick={onUnconfirm} disabled={busy} data-ai-unconfirm="">Unconfirm</Button>)
    : (onConfirm && state !== "working" && <Button T={T} size="sm" variant="gold" icon={Check} onClick={onConfirm} loading={busy} data-ai-confirm="">Confirm</Button>));
  const redo = canConfirm && onRedo && state !== "working" && !checked
    ? <Button T={T} size="sm" variant="subtle" icon={RotateCcw} onClick={onRedo} disabled={busy}>{redoLabel}</Button> : null;
  const hasFooter = meta.length || confirmBtns || redo || actions || footerNote;
  return (
    <section {...dataProps(rest)} data-ai-card="" data-hover={hover ? "" : undefined} aria-labelledby={title ? titleId : undefined}
      aria-busy={state === "working" || busy || undefined}
      className="ai-card ai-rise"
      style={{ ...cssVars(T), minWidth:0, borderRadius:R.lg, overflow:"hidden", color:T.text,
        border:"1px solid transparent",
        background: `${a.wash} padding-box, linear-gradient(${T.surface}, ${T.surface}) padding-box, ${a.edge} border-box`,
        boxShadow: isLight(T) ? `0 1px 2px rgba(16,42,71,0.06), 0 12px 28px -18px ${a.indigo}55` : `0 14px 34px -22px ${a.indigo}88`,
        ...style }}>
      {!checked && state !== "error" && <span className="ai-edge-run" aria-hidden="true"><i /></span>}
      <div style={{ display:"flex", flexDirection:"column", gap: compact ? SP.sm : SP.md, padding:pad }}>
        <header style={{ display:"flex", alignItems:"flex-start", gap:SP.md, flexWrap:"wrap" }}>
          <span aria-hidden="true" style={{ width: compact ? 28 : 34, height: compact ? 28 : 34, flexShrink:0, borderRadius:R.md,
            display:"flex", alignItems:"center", justifyContent:"center",
            background:`linear-gradient(135deg, ${a.gold}2E, ${a.indigo}2E)`, border:`1px solid ${a.gold}40` }}>
            <Icon size={compact ? 14 : 16} color={a.goldInk} strokeWidth={2} className={Icon === Sparkles ? "ai-spark" : undefined} />
          </span>
          <div style={{ flex:"1 1 220px", minWidth:0 }}>
            <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
              <AiBadge T={T} live={false} />
              {kicker && <span style={{ ...TYPE.label, color:T.muted }}>{kicker}</span>}
            </div>
            {title && <h3 id={titleId} style={{ margin:"4px 0 0", fontFamily:brandSerif(), fontWeight:600,
              fontSize: compact ? 15.5 : 17.5, lineHeight:1.28, color:T.text, overflowWrap:"anywhere" }}>{title}</h3>}
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
            {headerRight}
            <AiStatePill T={T} state={state} label={stateLabel} checkedBy={checkedBy} checkedAt={checkedAt} />
          </div>
        </header>
        {children && <div style={{ ...TYPE.body, color:T.textSoft || T.text, minWidth:0 }}>{children}</div>}
        {sources && <SourceRow T={T} sources={sources} />}
      </div>
      {hasFooter && <footer style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:SP.sm, flexWrap:"wrap",
        padding:`${SP.sm}px ${pad}px`, borderTop:`1px solid ${T.border}`, background: isLight(T) ? "rgba(244,247,251,0.7)" : "rgba(255,255,255,0.02)" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", minWidth:0, ...TYPE.caption, color:T.muted }}>
          {meta.length > 0 && <span style={{ display:"inline-flex", alignItems:"center", gap:5, minWidth:0 }}>
            <Cpu size={11.5} aria-hidden="true" style={{ flexShrink:0 }} />
            <span style={{ overflowWrap:"anywhere" }}>{meta.join(" · ")}</span></span>}
          {checked && checkedBy && <span style={{ color:hueText(T, T.positive) }}>Confirmed by {checkedBy}{checkedAt ? `, ${aiStamp(checkedAt)}` : ""}</span>}
          {footerNote && <span>{footerNote}</span>}
        </div>
        {(confirmBtns || redo || actions) && <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", marginLeft:"auto" }}>
          {actions}{redo}{confirmBtns}</div>}
      </footer>}
    </section>
  );
}

// ─── THINKING ────────────────────────────────────────────────────────────────
// Shimmer lines + live timer while the assistant works. `startedAt` (ms epoch)
// keeps the timer right across re-renders; without it the timer starts on mount.
// `steps` (optional) = ["Reading the PDF", "Checking the cost table", …]; `step`
// = index of the current one. Under reduced motion the shimmer stops and the
// timer still counts. role="status": screen readers hear the label once, not
// every tick.
export function AiThinking({ T, label = "The assistant is reading", startedAt, lines = 3, steps, step = 0, onCancel,
  cancelLabel = "Cancel", compact = false, framed = true, style, ...rest }) {
  injectAiCss();
  const a = aiTokens(T);
  const t0 = useRef(startedAt || Date.now());
  useEffect(() => { if (startedAt) t0.current = startedAt; }, [startedAt]);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 100); return () => clearInterval(id); }, []);
  const secs = Math.max(0, (now - t0.current) / 1000);
  const widths = [92, 78, 86, 64, 72].slice(0, Math.max(1, lines));
  const cur = steps && steps.length ? steps[Math.min(step, steps.length - 1)] : null;
  return (
    <div {...dataProps(rest)} data-ai-thinking="" role="status" aria-live="polite" aria-busy="true"
      style={{ ...cssVars(T), minWidth:0, display:"flex", flexDirection:"column", gap:SP.sm,
        ...(framed ? { padding: compact ? SP.md : SP.lg, borderRadius:R.lg, border:"1px solid transparent",
          background:`${a.wash} padding-box, linear-gradient(${T.surface}, ${T.surface}) padding-box, ${a.edge} border-box` } : {}),
        ...style }}>
      <div style={{ display:"flex", alignItems:"center", gap:SP.sm, flexWrap:"wrap" }}>
        <span aria-hidden="true" className="ai-glow" style={{ width:26, height:26, borderRadius:"50%", flexShrink:0,
          display:"flex", alignItems:"center", justifyContent:"center",
          background:`radial-gradient(circle at 35% 30%, ${a.gold}66, ${a.indigo}44 70%)`, boxShadow:`0 0 14px ${a.indigo}55` }}>
          <Sparkles size={13} color="#FFFFFF" strokeWidth={2.4} />
        </span>
        <span style={{ ...TYPE.h3, fontSize:13.5, color:T.text, minWidth:0 }}>
          {label}<span className="ai-dots" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span>
        </span>
        <span aria-hidden="true" style={{ marginLeft:"auto", display:"inline-flex", alignItems:"center", gap:4,
          ...TYPE.mono, fontSize:11.5, color:a.indigoInk, fontVariantNumeric:"tabular-nums" }}>
          <Clock size={11.5} />{secs < 60 ? `${secs.toFixed(1)} s` : `${Math.floor(secs / 60)} min ${Math.floor(secs % 60)} s`}
        </span>
        {onCancel && <Button T={T} size="sm" variant="ghost" icon={X} onClick={onCancel} data-ai-cancel="">{cancelLabel}</Button>}
      </div>
      {cur && <div style={{ ...TYPE.caption, color:T.muted }} data-ai-step={step}>
        Step {Math.min(step, steps.length - 1) + 1} of {steps.length} · {cur}</div>}
      <div aria-hidden="true" style={{ display:"flex", flexDirection:"column", gap:7 }}>
        {widths.map((w, i) => <span key={i} className="ai-shim" style={{ display:"block", height: compact ? 8 : 10, width:`${w}%`,
          borderRadius:R.pill, background: isLight(T) ? "#E9EEF6" : "rgba(255,255,255,0.06)" }}>
          <i style={{ animationDelay:`${i * 0.18}s` }} /></span>)}
      </div>
    </div>
  );
}

// ─── SUGGESTION ──────────────────────────────────────────────────────────────
// One suggestion the PMO can accept or dismiss (a risk, a data-quality fix …).
//   kind: short label ("Suggested risk", "Data check"); tone: accent colour
//   state: "open" | "accepted" | "dismissed" (controlled by the caller)
//   onAccept / onDismiss / onUndo; readOnly hides the buttons (guests, Head PMO)
//   detail: one or two lines; from → to: optional "Change X to Y" preview
export function AiSuggestion({ T, kind = "Suggestion", title, detail, from, to, tone, sources, state = "open",
  onAccept, onDismiss, onUndo, acceptLabel = "Accept", dismissLabel = "Dismiss", readOnly = false, busy = false,
  icon:Icon = Sparkles, style, ...rest }) {
  injectAiCss();
  const a = aiTokens(T);
  const c = tone || a.indigo;
  const titleId = useId();
  const done = state !== "open";
  const doneText = state === "accepted" ? "Accepted" : "Dismissed";
  return (
    <div {...dataProps(rest)} data-ai-suggestion="" data-state={state} role="group" aria-labelledby={titleId}
      className="ai-sugg ai-rise"
      style={{ ...cssVars(T), position:"relative", minWidth:0, display:"flex", gap:SP.md, alignItems:"flex-start", flexWrap:"wrap",
        padding:`${SP.md}px ${SP.md}px ${SP.md}px ${SP.lg}px`, borderRadius:R.md, overflow:"hidden",
        background: T.surface, border:`1px solid ${T.border}`, boxShadow: isLight(T) ? T.shadowSm : "none", ...style }}>
      <span aria-hidden="true" style={{ position:"absolute", left:0, top:0, bottom:0, width:3,
        background: state === "accepted" ? T.positive : done ? T.border : `linear-gradient(180deg, ${a.gold}, ${c})` }} />
      <span aria-hidden="true" style={{ width:28, height:28, borderRadius:R.sm, flexShrink:0, display:"flex", alignItems:"center",
        justifyContent:"center", background:`${c}${isLight(T) ? "17" : "24"}` }}>
        <Icon size={14} color={hueText(T, c)} strokeWidth={2} /></span>
      <div style={{ flex:"1 1 240px", minWidth:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
          <AiBadge T={T} live={false} />
          <span style={{ ...TYPE.label, color:hueText(T, c) }}>{kind}</span>
        </div>
        <div id={titleId} style={{ ...TYPE.h3, color:T.text, marginTop:3, overflowWrap:"anywhere",
          textDecoration: state === "dismissed" ? "line-through" : "none", textDecorationColor:T.muted }}>{title}</div>
        {detail && <div style={{ ...TYPE.bodySm, color:T.muted, marginTop:2 }}>{detail}</div>}
        {(from !== undefined || to !== undefined) && <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", marginTop:6 }}>
          {from !== undefined && <span style={{ ...TYPE.mono, padding:"2px 7px", borderRadius:R.sm, color:T.muted,
            background:T.surfaceRaised, border:`1px solid ${T.border}`, textDecoration:"line-through" }}>{from === "" || from === null ? "empty" : from}</span>}
          <ArrowRight size={12} color={T.muted} aria-label="becomes" />
          {to !== undefined && <span style={{ ...TYPE.mono, padding:"2px 7px", borderRadius:R.sm, color:hueText(T, T.positive),
            background:`${T.positive}${isLight(T) ? "14" : "1A"}`, border:`1px solid ${T.positive}40` }}>{to}</span>}
        </div>}
        {sources && <SourceRow T={T} sources={sources} style={{ marginTop:8 }} />}
      </div>
      <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", marginLeft:"auto", alignSelf:"center" }}>
        {done ? <>
          <span role="status" style={{ display:"inline-flex", alignItems:"center", gap:4, ...TYPE.caption, fontWeight:600,
            color: state === "accepted" ? hueText(T, T.positive) : T.muted }}>
            {state === "accepted" ? <Check size={12} /> : <X size={12} />}{doneText}</span>
          {onUndo && !readOnly && <Button T={T} size="sm" variant="subtle" icon={Undo2} onClick={onUndo} disabled={busy}>Undo</Button>}
        </> : !readOnly && <>
          {onDismiss && <Button T={T} size="sm" variant="ghost" icon={X} onClick={onDismiss} disabled={busy} data-ai-dismiss="">{dismissLabel}</Button>}
          {onAccept && <Button T={T} size="sm" variant="gold" icon={Check} onClick={onAccept} loading={busy} data-ai-accept="">{acceptLabel}</Button>}
        </>}
      </div>
    </div>
  );
}

// ─── BRIEF CARD ──────────────────────────────────────────────────────────────
// A short written brief: the situation (1-3 sentences), a "needs attention" list
// and open questions. Built on AiCard (same edge, pill, footer, Confirm).
//   attention: [{ text, meta?, tone?, onClick?, href?, source? }]
//   questions: [string | { text, onClick? }]  (e.g. "Ask the assistant")
export function BriefCard({ T, title = "Portfolio brief", kicker = "Brief", situation, attention = [], questions = [],
  attentionLabel = "Needs attention", questionsLabel = "Open questions", ...cardProps }) {
  const a = aiTokens(T);
  const att = (attention || []).filter(Boolean);
  const qs = (questions || []).filter(Boolean);
  const sub = { ...TYPE.label, color:T.muted, margin:`0 0 ${SP.sm}px` };
  return (
    <AiCard T={T} title={title} kicker={kicker} data-ai-brief="" {...cardProps}
      stateLabel={cardProps.stateLabel || ((cardProps.state || "unchecked") === "unchecked" ? "AI brief · not checked" : undefined)}>
      <div style={{ display:"flex", flexDirection:"column", gap:SP.lg }}>
        {situation && <p style={{ margin:0, fontFamily:brandSerif(), fontSize:15.5, lineHeight:1.55, color:T.text }}>{situation}</p>}
        {att.length > 0 && <div>
          <h4 style={sub}>{attentionLabel} · {att.length}</h4>
          <ul style={{ listStyle:"none", margin:0, padding:0, display:"flex", flexDirection:"column", gap:6 }}>
            {att.map((it, i) => {
              const c = it.tone || T.warning;
              const Tag = it.href ? "a" : it.onClick ? "button" : "div";
              return <li key={i} style={{ minWidth:0 }}>
                <Tag href={it.href} onClick={it.onClick} type={it.onClick && !it.href ? "button" : undefined}
                  className={it.href || it.onClick ? "pmo-focusable ai-src" : undefined}
                  style={{ display:"flex", alignItems:"flex-start", gap:10, width:"100%", boxSizing:"border-box", textAlign:"left", font:"inherit",
                    padding:"8px 10px", borderRadius:R.md, textDecoration:"none", color:T.text,
                    cursor: it.href || it.onClick ? "pointer" : "default",
                    background:`${c}${isLight(T) ? "0D" : "12"}`, border:`1px solid ${c}${isLight(T) ? "33" : "2E"}` }}>
                  <span aria-hidden="true" style={{ width:8, height:8, borderRadius:"50%", background:c, marginTop:6, flexShrink:0,
                    boxShadow:`0 0 0 3px ${c}26` }} />
                  <span style={{ flex:1, minWidth:0 }}>
                    <span style={{ ...TYPE.bodySm, fontSize:12.5, color:T.text, fontWeight:500, display:"block", overflowWrap:"anywhere" }}>{it.text}</span>
                    {(it.meta || it.source) && <span style={{ display:"flex", flexWrap:"wrap", gap:6, alignItems:"center", marginTop:3 }}>
                      {it.meta && <span style={{ ...TYPE.caption, color:T.muted }}>{it.meta}</span>}
                      {it.source && <SourceChip T={T} {...it.source} />}
                    </span>}
                  </span>
                  {(it.href || it.onClick) && <ArrowRight size={13} color={T.muted} aria-hidden="true" style={{ marginTop:4, flexShrink:0 }} />}
                </Tag>
              </li>;
            })}
          </ul>
        </div>}
        {qs.length > 0 && <div>
          <h4 style={sub}>{questionsLabel}</h4>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            {qs.map((q, i) => {
              const text = typeof q === "string" ? q : q.text;
              const click = typeof q === "string" ? undefined : q.onClick;
              const Tag = click ? "button" : "span";
              return <Tag key={i} type={click ? "button" : undefined} onClick={click}
                className={click ? "pmo-focusable ai-src" : undefined}
                style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"5px 11px", borderRadius:R.pill, font:`500 12px/1.4 ${FONT.body}`,
                  color:a.indigoInk, background:`${a.indigo}${isLight(T) ? "12" : "1A"}`, border:`1px dashed ${a.indigo}${isLight(T) ? "66" : "59"}`,
                  cursor: click ? "pointer" : "default", textAlign:"left", maxWidth:"100%" }}>
                <CircleHelp size={12.5} aria-hidden="true" style={{ flexShrink:0 }} /><span style={{ overflowWrap:"anywhere" }}>{text}</span></Tag>;
            })}
          </div>
        </div>}
      </div>
    </AiCard>
  );
}

// ─── EMPTY ───────────────────────────────────────────────────────────────────
// Empty AI state: nothing read yet ("No reading yet" + Read now), or a calm
// all-clear (`celebrate`: "Nothing needs attention"). Same layout as EmptyState.
export function AiEmpty({ T, title = "No AI reading yet", message, action, celebrate = false, compact = false, style, ...rest }) {
  injectAiCss();
  const a = aiTokens(T);
  const w = compact ? 96 : 120, h = compact ? 70 : 86;
  const c = celebrate ? T.positive : a.indigo;
  return (
    <div {...dataProps(rest)} data-ai-empty="" className="ai-rise" style={{ display:"flex", flexDirection:"column", alignItems:"center",
      justifyContent:"center", gap:SP.sm, textAlign:"center", padding: compact ? `${SP.xl}px ${SP.lg}px` : `${SP.xxxl}px ${SP.xl}px`, ...style }}>
      <div aria-hidden="true" style={{ position:"relative", width:w, height:h, marginBottom:4 }}>
        <svg width={w} height={h} viewBox="0 0 120 86" fill="none" style={{ position:"absolute", inset:0 }}>
          <ellipse cx="60" cy="77" rx="42" ry="6" fill={c} opacity="0.10" />
          <circle cx="60" cy="42" r="34" stroke={a.gold} strokeOpacity="0.35" strokeDasharray="3 7" className="ai-glow" />
          <circle cx="60" cy="42" r="25" stroke={c} strokeOpacity="0.30" />
          <path d="M102 16l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill={a.gold} opacity="0.9" className="ai-spark" />
          <circle cx="16" cy="30" r="2.2" fill={a.gold} opacity="0.6" />
          <circle cx="98" cy="62" r="1.8" fill={c} opacity="0.7" />
        </svg>
        <div style={{ position:"absolute", left:"50%", top:"50%", transform:"translate(-50%,-58%)",
          width: compact ? 34 : 40, height: compact ? 34 : 40, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center",
          background:`radial-gradient(circle at 35% 30%, ${a.gold}${isLight(T) ? "40" : "55"}, ${c}${isLight(T) ? "30" : "44"} 75%), ${T.surface}`,
          border:`1.5px solid ${c}55`, boxShadow:`0 4px 16px ${c}33` }}>
          {celebrate ? <Check size={compact ? 16 : 18} color={hueText(T, c)} strokeWidth={2.2} />
            : <Sparkles size={compact ? 16 : 18} color={a.goldInk} strokeWidth={2} />}
        </div>
      </div>
      <div style={{ ...TYPE.h3, color:T.text, fontFamily:brandSerif(), fontSize:16 }}>{title}</div>
      {message && <div style={{ ...TYPE.bodySm, color:T.muted, maxWidth:380 }}>{message}</div>}
      {action && <div style={{ marginTop:SP.xs }}>{action}</div>}
    </div>
  );
}
