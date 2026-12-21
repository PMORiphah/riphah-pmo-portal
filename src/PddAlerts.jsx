import { useState, useEffect, useRef } from "react";
import { AlertTriangle, Mail, Send, ExternalLink, X, ChevronRight } from "lucide-react";
import { TYPE, SP, R, MOTION, BRAND } from "./theme.js";
import { CountUp, Dialog, Button } from "./ui.jsx";
import { useNear } from "./presence.jsx";

/* ═══════════════════════════════════════════════════════════════════════════
   PDD NOT SUBMITTED — start date under 20 days away

   Two variants sharing one row renderer. Both fire once per session, 5s
   after login — same timing and "full-screen modal, settle first" reasoning
   as the existing DeadlineAlertPopups, but a different shape: this is a
   count-then-list-then-act flow for PMO, and a direct list for PM, not a
   one-card-at-a-time carousel.
   ═══════════════════════════════════════════════════════════════════════════ */

const urgencyColor = (days) => days <= 5 ? "#E5484D" : days <= 12 ? "#E8A63C" : "#D8B04A";
const daysLabel = (d) => d === 0 ? "Starts today" : `Starts in ${d} day${d === 1 ? "" : "s"}`;
const titleOf = (p) => (p.code && p.code !== "-") ? `${p.code} — ${p.name}` : p.name;

function useFiveSecondFetch(session, supa, table, enabled, delayMs = 5000) {
  const [rows, setRows] = useState(null);
  const firedFor = useRef(null);
  useEffect(() => {
    if (!enabled) return;
    if (firedFor.current === session?.access_token) return;
    firedFor.current = session?.access_token;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const r = await supa(`/rest/v1/${table}?select=*&order=days_until_start.asc`, {}, session.access_token);
        if (!cancelled) setRows(Array.isArray(r) ? r : []);
      } catch { if (!cancelled) setRows([]); }
    }, delayMs);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [session?.access_token, enabled]);
  return rows;
}

function ProjectRow({ T, p, index, showPM }) {
  const near = useNear();
  const color = urgencyColor(p.days_until_start);
  const critical = p.days_until_start <= 5;
  return (
    <div ref={near} className="pmo-near pmo-card-in" style={{
      "--near-light": `${color}18`,
      display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
      borderRadius: R.md, border: `1px solid ${color}33`,
      background: `linear-gradient(90deg, ${color}12, transparent)`,
      marginBottom: 8, animationDelay: `${Math.min(index, 14) * 45}ms`,
    }}>
      {critical && (
        <span className="pmo-live-dot" style={{ width: 7, height: 7, borderRadius: "50%",
          background: color, flexShrink: 0, boxShadow: `0 0 8px ${color}` }} />
      )}
      {!critical && <span style={{ width: 7, height: 7, borderRadius: "50%", background: color, flexShrink: 0, opacity: 0.7 }} />}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...TYPE.bodySm, color: T.text, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {titleOf(p)}
        </div>
        <div style={{ ...TYPE.caption, color: T.dim, marginTop: 2, display: "flex", gap: 8, alignItems: "center" }}>
          <span>{p.campus || "—"}</span>
          <span>·</span>
          <span style={{ color, fontWeight: 700 }}>{daysLabel(p.days_until_start)}</span>
          {showPM && (
            <>
              <span>·</span>
              {p.pm_name
                ? <span>{p.pm_name}</span>
                : <span style={{ color: "#E5484D", fontWeight: 700 }}>Assign Project Manager first</span>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── PMO variant: count → expand → send email ── */
export function PddAlertPMO({ T, session, supa, blockingAlertActive, setBlockingAlertActive }) {
  const rows = useFiveSecondFetch(session, supa, "pdd_pending_projects", session?.role === "pmo" && !session?.headView, 7000);   // not the view-only Head PMO
  const [dismissed, setDismissed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const holdingLock = useRef(false);

  const readyToShow = !!rows && rows.length > 0 && !dismissed;
  useEffect(() => {
    // Only claims the lock once the deadline-alert system (which fires on
    // the same timer and gets first claim) isn't holding it — this data is
    // already fetched and just waits quietly until the floor is free.
    const showing = readyToShow && !blockingAlertActive;
    if (showing && !holdingLock.current) { holdingLock.current = true; setBlockingAlertActive?.(true); }
    else if (!readyToShow && holdingLock.current) { holdingLock.current = false; setBlockingAlertActive?.(false); }
  }, [readyToShow, blockingAlertActive]);

  if (!readyToShow || (blockingAlertActive && !holdingLock.current)) return null;
  const unassigned = rows.filter(p => !p.pm_name).length;

  const sendEmails = async () => {
    setSending(true); setResult(null);
    try {
      const data = await supa("/functions/v1/send-pdd-reminders",
        { method: "POST", body: JSON.stringify({}) }, session.access_token);
      setResult({ ok: true, pms: data.pms_emailed, projects: data.projects_covered, unassigned: data.unassigned_projects });
    } catch (e) {
      setResult({ ok: false, msg: e.message });
    }
    setSending(false);
  };

  // Wave 2: the shared Dialog (Escape, focus trap, phone bottom sheet); same steps, wording and actions.
  const word = rows.length === 1 ? "PDD" : "PDDs";
  return (
    <Dialog T={T} zIndex={1310} width={expanded ? 620 : 460} icon={AlertTriangle} tone={T.danger} closeOnOutside={false}
      onClose={sending ? undefined : () => setDismissed(true)} escape={!sending} data-pdd-alert="pmo"
      title={`${word} Pending Submission`} sub="Planned start date under 20 days away"
      bodyStyle={expanded ? { padding: `${SP.md}px ${SP.xl}px 0` } : undefined}
      footer={!expanded ? <>
        <Button T={T} variant="ghost" onClick={() => setDismissed(true)}>Dismiss</Button>
        <Button T={T} variant="gold" onClick={() => setExpanded(true)}>Show list <ChevronRight size={14} /></Button>
      </> : (
        <div style={{ width: "100%" }}>
          {result && (
            <div style={{ marginBottom: 10, padding: "9px 13px", borderRadius: R.md, ...TYPE.caption,
              background: result.ok ? `${T.positive}1A` : `${T.danger}1A`,
              border: `1px solid ${result.ok ? T.positive : T.danger}4D`,
              color: T.textOf(result.ok ? T.positive : T.danger) }}>
              {result.ok
                ? `Emailed ${result.pms} project manager${result.pms === 1 ? "" : "s"}, covering ${result.projects} project${result.projects === 1 ? "" : "s"}.${result.unassigned ? ` ${result.unassigned} project${result.unassigned === 1 ? "" : "s"} skipped — no PM assigned.` : ""}`
                : result.msg}
            </div>
          )}
          <div style={{ display: "flex", gap: SP.sm, justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
            <span style={{ ...TYPE.caption, color: T.dim }}>
              {unassigned > 0 ? `${unassigned} of ${rows.length} have no PM assigned` : "All projects have an assigned PM"}
            </span>
            <Button T={T} variant="gold" icon={Mail} onClick={sendEmails} loading={sending} disabled={unassigned === rows.length}>
              {sending ? "Sending…" : "Send email to project managers"}
            </Button>
          </div>
        </div>
      )}>
      {!expanded ? (
        <div style={{ padding: `${SP.md}px 0`, textAlign: "center" }}>
          <div style={{ fontSize: 56, fontWeight: 800, color: T.textOf(T.danger), lineHeight: 1,
            textShadow: `0 0 28px ${T.danger}55`, marginBottom: 8, fontVariantNumeric: "tabular-nums" }}>
            <CountUp value={rows.length} />
          </div>
          <div style={{ ...TYPE.bodySm, color: T.textSoft }}>
            project{rows.length === 1 ? "" : "s"} with a planned start date coming up in under 20 days {rows.length === 1 ? "is" : "are"} still missing {rows.length === 1 ? "a PDD" : "PDDs"}.
          </div>
        </div>
      ) : (
        rows.map((p, i) => <ProjectRow key={p.id} T={T} p={p} index={i} showPM />)
      )}
    </Dialog>
  );
}

/* ── PM variant: direct list + submit link ── */
export function PddAlertPM({ T, session, supa, blockingAlertActive, setBlockingAlertActive }) {
  const rows = useFiveSecondFetch(session, supa, "pdd_pending_projects", session?.role === "project_manager", 7000);
  const [dismissed, setDismissed] = useState(false);
  const holdingLock = useRef(false);

  const readyToShow = !!rows && rows.length > 0 && !dismissed;
  useEffect(() => {
    const showing = readyToShow && !blockingAlertActive;
    if (showing && !holdingLock.current) { holdingLock.current = true; setBlockingAlertActive?.(true); }
    else if (!readyToShow && holdingLock.current) { holdingLock.current = false; setBlockingAlertActive?.(false); }
  }, [readyToShow, blockingAlertActive]);

  if (!readyToShow || (blockingAlertActive && !holdingLock.current)) return null;

  return (
    <Dialog T={T} zIndex={1310} width={560} icon={AlertTriangle} tone={T.danger} closeOnOutside={false}
      onClose={() => setDismissed(true)} data-pdd-alert="pm"
      title={`${rows.length === 1 ? "PDD" : "PDDs"} Submission Needed`}
      sub={`${rows.length} of your project${rows.length === 1 ? "" : "s"} start${rows.length === 1 ? "s" : ""} within 20 days`}
      footer={<>
        <Button T={T} variant="ghost" onClick={() => setDismissed(true)}>Dismiss</Button>
        <a href="https://pmo.riphah.edu.pk/login" target="_blank" rel="noopener noreferrer"
          className="pmo-focusable pmo-btn" style={{ display: "flex", alignItems: "center", gap: 7,
            padding: "9px 18px", background: `linear-gradient(135deg, ${BRAND.gold}, ${BRAND.goldDeep || "#C47818"})`,
            border: "none", borderRadius: R.md, color: "#1A1206", fontWeight: 700, fontSize: 13,
            fontFamily: TYPE.body.fontFamily, cursor: "pointer", textDecoration: "none" }}>
          <Send size={13} /> Submit {rows.length === 1 ? "PDD" : "PDDs"} <ExternalLink size={12} />
        </a>
      </>}>
      <div style={{ ...TYPE.bodySm, color: T.textSoft, lineHeight: 1.55, marginBottom: SP.md }}>
        Please submit the {rows.length === 1 ? "PDD" : "PDDs"} for the project{rows.length === 1 ? "" : "s"} below as soon as possible, so the planned start date isn't put at risk.
      </div>
      {rows.map((p, i) => <ProjectRow key={p.id} T={T} p={p} index={i} showPM={false} />)}
    </Dialog>
  );
}
