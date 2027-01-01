// Super AI (preview only): "Second reading (AI)" in PMO Review → a PDD → Review tab, next to the code checks
// and the first AI reading. Shows the newest ai_suggestions row of kind pdd_review for this PDD (ref_id = PDD id):
// checks grouped by status (warn → note → ok) with the PDD's own words quoted. Guidance only: it never changes
// Ready / Needs changes. The PMO can mark it read (status accepted); Head PMO and reviewers only read.
import { useState, useEffect } from "react";
import { AlertTriangle, Info, CheckCircle2, BookOpenCheck, Eye, ChevronDown } from "lucide-react";
import { TYPE, SP, R, FONT } from "../theme.js";
import { Button } from "../ui.jsx";
import { canEditPmo } from "../headView.js";
import { hueText } from "../ds.jsx";
import { AiCard, AiThinking } from "../aikit.jsx";
import { bodyOf } from "./aiData.js";

export const PDD_GROUPS = [
  { key:"warn", label:"Worth a closer look", Icon:AlertTriangle, tone:(T) => T.warning },
  { key:"note", label:"Notes", Icon:Info, tone:(T) => T.violet || T.blue },
  { key:"ok",   label:"Looks fine", Icon:CheckCircle2, tone:(T) => T.positive },
];

/** The checks of a pdd_review body, grouped by status (unknown statuses count as notes). */
export function groupChecks(body) {
  const checks = Array.isArray(body?.checks) ? body.checks.filter(c => c && (c.finding || c.quote)) : [];
  const g = { warn:[], note:[], ok:[] };
  for (const c of checks) (g[c.status] || g.note).push(c);
  return g;
}

/** Grouped checks with quotes; used here and in AI Studio's inbox. */
export function PddChecks({ T, body, collapseOk = true }) {
  const g = groupChecks(body);
  const [showOk, setShowOk] = useState(!collapseOk);
  const light = T.mode === "light";
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:SP.md }}>
      {body?.summary && <p style={{ margin:0, ...TYPE.body, color:T.text }}>{body.summary}</p>}
      {PDD_GROUPS.map(({ key, label, Icon, tone }) => {
        const list = g[key];
        if (!list.length) return null;
        const c = tone(T);
        const hidden = key === "ok" && !showOk;
        return (
          <div key={key} data-ai-check-group={key}>
            <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:6 }}>
              <Icon size={13} color={hueText(T, c)} aria-hidden="true" />
              <span style={{ ...TYPE.label, color:hueText(T, c) }}>{label} · {list.length}</span>
              {key === "ok" && collapseOk && (
                <button type="button" onClick={() => setShowOk(v => !v)} className="pmo-focusable"
                  style={{ marginLeft:4, background:"none", border:"none", cursor:"pointer", color:T.muted, ...TYPE.caption,
                    display:"inline-flex", alignItems:"center", gap:3 }}>
                  {showOk ? "Hide" : "Show"}<ChevronDown size={12} style={{ transform: showOk ? "rotate(180deg)" : "none" }} />
                </button>
              )}
            </div>
            {!hidden && <ul style={{ listStyle:"none", margin:0, padding:0, display:"flex", flexDirection:"column", gap:6 }}>
              {list.map((ch, i) => (
                <li key={i} style={{ minWidth:0, padding:"8px 11px", borderRadius:R.md,
                  background:`${c}${light ? "0B" : "10"}`, border:`1px solid ${c}${light ? "2E" : "26"}`,
                  borderLeftWidth:3, borderLeftColor:c }}>
                  <div style={{ display:"flex", gap:8, alignItems:"baseline", flexWrap:"wrap" }}>
                    {ch.area && <span style={{ ...TYPE.caption, fontWeight:650, color:T.text }}>{ch.area}</span>}
                    {ch.finding && <span style={{ ...TYPE.bodySm, color:T.textSoft || T.text, overflowWrap:"anywhere" }}>{ch.finding}</span>}
                  </div>
                  {ch.quote && <blockquote style={{ margin:"6px 0 0", padding:"4px 10px", borderLeft:`2px solid ${T.border}`,
                    font:`italic 12px/1.5 ${FONT.body}`, color:T.muted, overflowWrap:"anywhere" }}>“{ch.quote}”</blockquote>}
                </li>
              ))}
            </ul>}
          </div>
        );
      })}
    </div>
  );
}

export function PddSecondReading({ T, session, supa, row, isCompact, fallback = null }) {
  const [st, setSt] = useState({ phase:"loading", at:Date.now() });
  const [busy, setBusy] = useState(false);
  const canMark = canEditPmo(session);

  useEffect(() => {
    let alive = true;
    setSt({ phase:"loading", at:Date.now() });
    supa(`/rest/v1/ai_suggestions?select=id,kind,ref_id,title,body,status,decided_at,model,created_at&kind=eq.pdd_review&ref_id=eq.${encodeURIComponent(String(row.id))}&order=created_at.desc&limit=1`,
      {}, session.access_token)
      .then(r => { if (alive) setSt({ phase:"ready", s: Array.isArray(r) ? r[0] || null : null }); })
      .catch(e => { if (alive) setSt({ phase:"error", error:e.message }); });
    return () => { alive = false; };
  }, [row?.id, session?.access_token, supa]);

  if (st.phase === "loading") return <AiThinking T={T} compact lines={2} startedAt={st.at} label="Loading the second reading" />;
  // A role that cannot read suggestions (RLS) or a PDD not read yet: nothing to add to the page.
  if (st.phase === "error" || !st.s) return fallback;
  const s = st.s;
  const body = bodyOf(s);
  const g = groupChecks(body);
  const read = s.status !== "open";
  const mark = async (status) => {
    setBusy(true);
    try {
      const patch = status === "open" ? { status, decided_by:null, decided_at:null }
        : { status, decided_by:session.user_id, decided_at:new Date().toISOString() };
      await supa(`/rest/v1/ai_suggestions?id=eq.${s.id}`, { method:"PATCH", body:JSON.stringify(patch) }, session.access_token);
      setSt({ phase:"ready", s:{ ...s, ...patch } });
    } catch (_) { /* the portal's refusal toast already says why */ }
    finally { setBusy(false); }
  };
  return (
    <AiCard T={T} data-ai-pdd-second="" icon={BookOpenCheck} kicker="Second reading (AI)" compact={isCompact}
      title={s.title || "Second reading of this PDD"}
      state={read ? "checked" : "unchecked"} stateLabel={read ? "Read by PMO" : "AI reading · not checked"}
      checkedAt={s.decided_at} model={s.model} at={s.created_at}
      headerRight={<span style={{ ...TYPE.caption, color:T.muted }}>{g.warn.length} to look at · {g.note.length} note{g.note.length === 1 ? "" : "s"} · {g.ok.length} fine</span>}
      footerNote={body.verdict ? `Assistant's view: ${body.verdict}` : "Guidance only: the result above is set by the code checks."}
      confirmSlot={canMark ? (read
        ? <Button T={T} size="sm" variant="ghost" onClick={() => mark("open")} disabled={busy}>Mark unread</Button>
        : <Button T={T} size="sm" variant="gold" icon={Eye} onClick={() => mark("accepted")} loading={busy} data-ai-mark-read="">Mark read</Button>) : null}>
      <PddChecks T={T} body={body} />
    </AiCard>
  );
}

export default PddSecondReading;
