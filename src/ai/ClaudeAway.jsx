// "Claude is unavailable right now" (PMO, 1 Jan 2027: everything in the portal is read and written by Claude Opus 5.6; when Claude cannot be reached,
// say so and offer Gemini). One look for every page. A function that asked Claude and got no answer replies
// { ok:false, unavailable, title, reason, error, offer_gemini }, as its body or as the body of an error; claudeAway() finds that in either.
// "Use Gemini" is the same request with gemini:true. It is never sent by the portal itself: only by a person who presses the button.
import { CloudOff, FileWarning, RotateCcw } from "lucide-react";
import { SP, R } from "../theme.js";
import { dataProps, CAN_HOVER } from "../ui.jsx";
import { goldText } from "../ds.jsx";

/** A reply, or the error thrown by supa() / aiCall() → { title, reason, unavailable, gemini }, or null when it is about something else. */
export function claudeAway(x) {
  const b = x && x.body && typeof x.body === "object" ? x.body : x;
  return b && b.ok === false && b.title ? { title:String(b.title), reason:String(b.reason || ""), unavailable:b.unavailable === true, gemini:b.offer_gemini === true } : null;
}

/** What to do instead: `no` from claudeAway(). `compact`: one line, for a small place. `busy`: a try is running. */
export function ClaudeAway({ T, no, onRetry, onGemini, compact = false, busy = false, style, ...rest }) {
  if (!no) return null;
  const Icon = /\bfile\b/i.test(no.title) ? FileWarning : CloudOff, ink = T.textOf ? T.textOf(T.warning) : T.warning;
  const button = (onClick, label, title, main, mark) => (
    <button type="button" className="pmo-focusable pmo-btn" disabled={busy} title={title} {...{ [mark]:"" }}
      onClick={(e) => { e.stopPropagation(); onClick(e); }}
      style={{ display:"inline-flex", alignItems:"center", gap:6, minHeight:!CAN_HOVER ? 40 : compact ? 30 : 34,
        padding:compact ? "4px 10px" : "6px 13px", borderRadius:R.sm, whiteSpace:"nowrap", cursor:busy ? "default" : "pointer", opacity:busy ? 0.55 : 1, background:"transparent", border:`1px solid ${main ? T.borderStrong || T.border : "transparent"}`,
        color:main ? goldText(T) : T.textSoft, fontWeight:600, fontSize:12.5, ...(main ? {} : { textDecoration:"underline", textUnderlineOffset:3, textDecorationColor:T.borderStrong || T.border }) }}>
      {main && <RotateCcw size={12} aria-hidden="true" />}{label}
    </button>);
  const buttons = (onRetry || (onGemini && no.gemini)) && (
    <span style={{ display:"inline-flex", flexWrap:"wrap", alignItems:"center", gap:SP.xs }}>
      {onRetry && button(onRetry, "Try again", "Ask Claude again", true, "data-claude-retry")}
      {onGemini && no.gemini && button(onGemini, "Use Gemini", "Google's Gemini answers this once. Everything else stays with Claude.", false, "data-use-gemini")}
    </span>);
  return (
    <div role="status" {...dataProps(rest)} data-claude-away={no.unavailable ? "unavailable" : "no-answer"}
      style={{ display:"flex", gap:`${SP.sm}px 10px`, alignItems:"center", flexWrap:"wrap", textAlign:"left",
        padding:compact ? `${SP.sm}px ${SP.md}px` : `${SP.md}px`, borderRadius:compact ? R.md : R.lg, background:`${T.warning}12`, border:`1px solid ${T.warning}40`, ...style }}>
      <div style={{ display:"flex", gap:10, alignItems:"flex-start", flex:"1 1 200px", minWidth:0 }}>
        <Icon size={compact ? 14 : 16} color={ink} aria-hidden="true" style={{ flexShrink:0, marginTop:2 }} />
        <div style={{ minWidth:0 }}>
          {compact
            ? <span style={{ fontSize:12.5, color:T.textSoft, lineHeight:1.5 }}><b style={{ color:T.text, fontWeight:600 }}>{no.title}.</b> {no.reason}</span>
            : <>
                <div style={{ fontSize:13.5, fontWeight:600, color:T.text }}>{no.title}</div>
                {no.reason && <div style={{ fontSize:12.5, color:T.textSoft, lineHeight:1.55, marginTop:2 }}>{no.reason}</div>}
                {buttons && <div style={{ marginTop:SP.sm }}>{buttons}</div>}
              </>}
        </div>
      </div>
      {compact && buttons}
    </div>
  );
}
