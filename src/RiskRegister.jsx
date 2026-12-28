import { useState, useEffect, useCallback, useMemo, Fragment, lazy, Suspense } from "react";
import { AlertTriangle, ShieldAlert, Shield, Plus, Pencil, Trash2, X, ChevronDown } from "lucide-react";
import { TYPE, SP, R, MOTION, DATA, DK } from "./theme.js";
import { Select, CountUp, useViewport, EmptyState, Button } from "./ui.jsx";
import { PageHero, KpiGrid, KCard, WithHeroInk, Dialog, GoldButton, DateField, dsTableVars, dsTh, dsTd, RowActions, RowAction, SectionHead } from "./ds.jsx";
import { canEditPmo } from "./headView.js";
import { useNear } from "./presence.jsx";
import { nameInitials } from "./nameInitials.js";
import { AI_ON } from "./aiFlags.js";
// Super AI (preview only): "Suggest a risk" in the Add Risk form, PMO only. Lazy, so production never loads it.
const DraftAI = AI_ON ? lazy(() => import("./ai/DraftAI.jsx")) : null;
const RISK_FIELDS = { title: ["Title", "Risk"], description: ["Description"], category: ["Category"], probability: ["Probability", "Likelihood"],
  impact: ["Impact"], mitigation_plan: ["Mitigation", "Mitigation plan"] };
const RISK_NAMES = { title: "title", description: "description", category: "category", probability: "probability", impact: "impact", mitigation_plan: "mitigation" };

/* ═══════════════════════════════════════════════════════════════════════════
   RISK REGISTER

   Standard PM risk management: every risk scored on a 3x3 probability x
   impact matrix (the industry-standard convention), computed once centrally
   in project_risks_scored rather than duplicated as frontend logic the two
   could drift out of sync on.

   Two entry points share the same components: RiskRegisterPage (portfolio-
   wide, its own sidebar destination) and ProjectRisksPanel (a tab inside
   ProjectDetailPage, project pre-selected and locked). Visibility mirrors
   the rest of the portal exactly — Guest and PMO see everything, a PM sees
   only their own assigned projects' risks — enforced by RLS on the
   underlying table, not by anything client-side.
   ═══════════════════════════════════════════════════════════════════════════ */

const CATEGORY_META = {
  financial:  { label: "Financial" },
  schedule:   { label: "Schedule" },
  technical:  { label: "Technical" },
  vendor:     { label: "Vendor / Contractor" },
  regulatory: { label: "Regulatory" },
  resource:   { label: "Resource" },
  safety:     { label: "Safety" },
};
const LEVEL_LABEL = { low: "Low", medium: "Medium", high: "High" };
const STATUS_META = {
  open:       { label: "Open" },
  monitoring: { label: "Monitoring" },
  mitigated:  { label: "Mitigated" },
  closed:     { label: "Closed" },
  realized:   { label: "Realized" },
};
const SEVERITY_META = {
  critical: { label: "Critical", color: "#E5484D" },
  high:     { label: "High",     color: "#F08A3C" },
  medium:   { label: "Medium",   color: "#E8B54A" },
  low:      { label: "Low",      color: "#22C4A8" },
};
// Same 3x3 scoring as the DB view (project_risks_scored) — kept here only
// for cells the matrix needs to render even when empty, never used to
// override what the server actually computed for a given risk.
function severityOf(prob, impact) {
  if (prob === "high" && impact === "high") return "critical";
  if ((prob === "high" && impact === "medium") || (prob === "medium" && impact === "high")) return "high";
  if (prob === "low" && impact === "low") return "low";
  return "medium";
}

function relDate(iso) {
  if (!iso) return "—";
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (d === 0) return "today";
  if (d === 1) return "yesterday";
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/* ── One matrix cell — its own component because useNear() is a hook and
   can't be called from inside the parent's .map(). Critical cells with real
   risks in them pulse, the same "only things that mean urgent breathe"
   language already used for live/pending indicators elsewhere in the
   portal — motion here is signal, not decoration. ── */
function MatrixCell({ T, prob, impact, sev, count, isActive, onClick }) {
  const near = useNear();
  const meta = SEVERITY_META[sev];
  const [hover, setHover] = useState(false);
  const pulse = sev === "critical" && count > 0;
  return (
    <button ref={near} className="pmo-near pmo-focusable" data-cell={`${prob}-${impact}`}
      onClick={onClick} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        "--near-light": `${meta.color}2A`,
        position: "relative", aspectRatio: "1.3/1", borderRadius: R.md, overflow: "hidden",
        // Selected: a white border (the Simulation reads it) and, outside it, a ring in the
        // text colour so the choice shows on light cards too (white alone vanished there).
        border: `${isActive ? 2 : 1.5}px solid ${isActive ? "#FFFFFF" : count ? `${meta.color}55` : "transparent"}`,
        outline: isActive ? `2px solid ${T.mode === "light" ? T.text : `${meta.color}AA`}` : "none", outlineOffset: 2,
        background: count
          ? `linear-gradient(135deg, ${meta.color}42, ${meta.color}14)`
          : `${meta.color}0D`,
        cursor: count ? "pointer" : "default", padding: 0,
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        transform: hover && count ? "translateY(-2px) scale(1.03)" : "translateY(0) scale(1)",
        boxShadow: hover && count ? `0 8px 22px -6px ${meta.color}66` : isActive ? `0 6px 18px -8px ${meta.color}88` : "none",
        transition: `transform ${MOTION.base}, box-shadow ${MOTION.base}, border-color ${MOTION.base}`,
      }}>
      {pulse && (
        <span className="pmo-live-dot" style={{
          position: "absolute", inset: 0, borderRadius: "inherit",
          boxShadow: `inset 0 0 0 1.5px ${meta.color}`, pointerEvents: "none",
        }} />
      )}
      {count > 0 && (
        <span style={{ fontSize: 22, fontWeight: 800, color: T.textOf ? T.textOf(meta.color) : meta.color, lineHeight: 1,
          textShadow: `0 0 18px ${meta.color}88`, position: "relative" }}>
          <CountUp value={count} />
        </span>
      )}
      <span style={{ ...TYPE.caption, fontSize: 9.5, color: count ? T.textSoft : T.dim, marginTop: 2,
        textTransform: "uppercase", letterSpacing: 0.5, position: "relative" }}>{meta.label}</span>
    </button>
  );
}

/* ── Risk matrix — the standard 3x3 probability x impact heat grid ── */
function RiskMatrix({ T, risks, onCellClick, activeCell }) {
  const IMPACTS = ["high", "medium", "low"];      // top to bottom
  const PROBS   = ["low", "medium", "high"];       // left to right
  const cellRisks = (prob, impact) => risks.filter(r => r.probability === prob && r.impact === impact && r.status !== "closed");

  return (
    <div data-tour="risk-matrix">
      <div style={{ display: "grid", gridTemplateColumns: "18px 56px repeat(3, 1fr)", gap: 6 }}>
        <div /><div />
        <div style={{ gridColumn: "3 / 6", ...TYPE.label, fontSize: 9.5, color: T.muted, textAlign: "center" }}>Probability →</div>
        <div style={{ gridRow: "3 / 6", gridColumn: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ ...TYPE.label, fontSize: 9.5, color: T.muted, writingMode: "vertical-rl", transform: "rotate(180deg)", whiteSpace: "nowrap" }}>Impact →</span>
        </div>
        <div style={{ gridColumn: 2 }} />
        {PROBS.map(p => (
          <div key={p} style={{ ...TYPE.caption, color: T.muted, textAlign: "center", fontWeight: 600 }}>{LEVEL_LABEL[p]}</div>
        ))}
        {IMPACTS.map(impact => (
          <Fragment key={impact}>
            <div style={{ gridColumn: 2, ...TYPE.caption, color: T.muted, fontWeight: 600, display: "flex",
              alignItems: "center", justifyContent: "flex-end", paddingRight: 4 }}>{LEVEL_LABEL[impact]}</div>
            {PROBS.map(prob => {
              const sev = severityOf(prob, impact);
              const rs = cellRisks(prob, impact);
              const isActive = activeCell && activeCell.prob === prob && activeCell.impact === impact;
              return (
                <MatrixCell key={`${prob}-${impact}`} T={T} prob={prob} impact={impact} sev={sev}
                  count={rs.length} isActive={isActive}
                  onClick={() => onCellClick(rs.length ? { prob, impact } : null)} />
              );
            })}
          </Fragment>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", marginTop: 12, justifyContent: "center" }}>
        {["low", "medium", "high", "critical"].map(k => (
          <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 5, ...TYPE.caption, fontSize: 10.5, color: T.muted }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: SEVERITY_META[k].color }} />{SEVERITY_META[k].label}</span>
        ))}
      </div>
    </div>
  );
}

/* Wave 2: a 3 x 3 glyph with the risk's own probability / impact cell lit. */
function PIGlyph({ prob, impact, color, T }) {
  const P = ["low", "medium", "high"], I = ["high", "medium", "low"];
  return (
    <span aria-hidden="true" style={{ display: "inline-grid", gridTemplateColumns: "repeat(3, 5px)", gap: 1.5, flexShrink: 0 }}>
      {I.map(i => P.map(p => {
        const on = p === prob && i === impact;
        return <span key={`${p}${i}`} style={{ width: 5, height: 5, borderRadius: 1.5, background: on ? color : (T.mode === "dark" ? "rgba(255,255,255,0.12)" : "rgba(16,42,71,0.12)") }} />;
      }))}
    </span>
  );
}
const initialsOf = (name) => String(name || "").replace(/\b(Mr|Mrs|Ms|Dr|Engr|Prof)\.?\s+/gi, "").trim().split(/\s+/).filter(Boolean)
  .map((w, i, a) => (i === 0 || i === a.length - 1) ? w[0] : "").join("").slice(0, 2).toUpperCase();

/* ── Table row ── */
function RiskRow({ T, risk, onEdit, onDelete, showProject, index = 0 }) {
  const meta = SEVERITY_META[risk.severity];
  const [hover, setHover] = useState(false);
  return (
    <tr className="pmo-card-in" data-risk={risk.id} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{ borderBottom: `1px solid ${T.border}`, background: hover ? `${meta.color}0A` : "transparent",
        transition: `background ${MOTION.base}`, animationDelay: `${Math.min(index, 12) * 45}ms` }}>
      <td style={{ padding: "10px 12px" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "2px 9px", borderRadius: R.pill,
          background: `${meta.color}1E`, color: T.textOf ? T.textOf(meta.color) : meta.color, ...TYPE.caption, fontWeight: 700,
          boxShadow: risk.severity === "critical" ? `0 0 10px ${meta.color}55` : "none" }}>
          <span className={risk.severity === "critical" ? "pmo-live-dot" : ""}
            style={{ width: 6, height: 6, borderRadius: "50%", background: meta.color }} />{meta.label}
        </span>
      </td>
      <td style={{ padding: "10px 12px", ...TYPE.bodySm, color: T.text, fontWeight: 600, maxWidth: 260 }}>
        {risk.title}
        {showProject && <div style={{ ...TYPE.caption, color: T.dim, fontWeight: 400, marginTop: 2 }}>{risk.project_name}</div>}
      </td>
      <td style={{ padding: "10px 12px", ...TYPE.caption, color: T.textSoft }}>{CATEGORY_META[risk.category]?.label}</td>
      <td style={{ padding: "10px 12px", ...TYPE.caption, color: T.textSoft }}>{LEVEL_LABEL[risk.probability]} / {LEVEL_LABEL[risk.impact]}</td>
      <td style={{ padding: "10px 12px", ...TYPE.caption, color: T.textSoft, textTransform: "capitalize" }}>{STATUS_META[risk.status]?.label}</td>
      <td style={{ padding: "10px 12px", ...TYPE.caption, color: T.dim }}>{risk.owner || "—"}</td>
      <td style={{ padding: "10px 12px", ...TYPE.caption, color: T.dim, whiteSpace: "nowrap" }}>{relDate(risk.date_identified)}</td>
      <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
        {onEdit && <button className="pmo-focusable" onClick={() => onEdit(risk)} title="Edit"
          style={{ background: "none", border: "none", color: hover ? T.textSoft : T.dim, cursor: "pointer", padding: 4,
            transition: `color ${MOTION.fast}` }}><Pencil size={13} /></button>}
        {onDelete && <button className="pmo-focusable" onClick={() => onDelete(risk)} title="Delete"
          style={{ background: "none", border: "none", color: hover ? T.dim : T.dim, cursor: "pointer", padding: 4}}><Trash2 size={13} /></button>}
      </td>
    </tr>
  );
}

/* ── Register table row (portfolio page, Wave 2): severity edge, P x I glyph, status pill,
   owner avatar; actions revealed on hover. The first four cells stay severity, risk,
   category and probability / impact (the Simulation lights those four). ── */
const STATUS_TONE = { open: "#4A9BE0", monitoring: "#E8B54A", mitigated: "#22C4A8", closed: "#8B9AAE", realized: "#E5484D" };
function RegisterRow({ T, risk, onEdit, onDelete }) {
  const meta = SEVERITY_META[risk.severity] || SEVERITY_META.medium;
  const td = dsTd(T);
  const st = STATUS_TONE[risk.status] || "#8B9AAE";
  const tx = (c) => (T.textOf ? T.textOf(c) : c);
  return (
    <tr className="ds-tr" data-risk={risk.id}>
      <td style={{ ...td, boxShadow: `inset 3px 0 0 ${meta.color}`, paddingLeft: 14 }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "2px 9px", borderRadius: R.pill,
          background: `${meta.color}1E`, color: tx(meta.color), ...TYPE.caption, fontWeight: 700, whiteSpace: "nowrap",
          boxShadow: risk.severity === "critical" ? `0 0 10px ${meta.color}55` : "none" }}>
          <span className={risk.severity === "critical" ? "pmo-live-dot" : ""}
            style={{ width: 6, height: 6, borderRadius: "50%", background: meta.color }} />{meta.label}
        </span>
      </td>
      <td style={{ ...td, fontWeight: 600 }}>
        <div style={{ fontSize: 13.5, lineHeight: 1.35, color: T.text, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }} title={risk.title}>{risk.title}</div>
        <div style={{ ...TYPE.caption, color: T.muted, fontWeight: 400, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={risk.project_name}>{risk.project_name}</div>
      </td>
      <td style={{ ...td, ...TYPE.caption, color: T.textSoft }}>{CATEGORY_META[risk.category]?.label}</td>
      <td style={{ ...td, ...TYPE.caption, color: T.textSoft }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <PIGlyph T={T} prob={risk.probability} impact={risk.impact} color={meta.color} />
          <span style={{ lineHeight: 1.3 }}>{LEVEL_LABEL[risk.probability]} / {LEVEL_LABEL[risk.impact]}</span>
        </span>
      </td>
      <td style={td}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "2px 8px", borderRadius: R.pill, whiteSpace: "nowrap",
          ...TYPE.caption, fontWeight: 600, color: tx(st), background: `${st}1A`, border: `1px solid ${st}40` }}>{STATUS_META[risk.status]?.label || risk.status}</span>
      </td>
      <td style={{ ...td, ...TYPE.caption, color: T.textSoft }}>
        {risk.owner ? (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 7, minWidth: 0, maxWidth: "100%" }} title={risk.owner}>
            <span aria-hidden="true" style={{ width: 24, height: 24, borderRadius: "50%", flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center",
              background: `${T.blueBright || "#4A9BE0"}22`, color: tx(T.blueBright || "#4A9BE0"), fontSize: 9.5, fontWeight: 700 }}>{initialsOf(risk.owner) || "?"}</span>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{risk.owner}</span>
          </span>
        ) : <span style={{ color: T.dim }}>—</span>}
      </td>
      <td style={{ ...td, ...TYPE.caption, color: T.muted, whiteSpace: "nowrap" }}>{relDate(risk.date_identified)}</td>
      <td style={{ ...td, textAlign: "right", padding: "6px 10px" }}>
        {(onEdit || onDelete) && <RowActions T={T}>
          {onEdit && <RowAction T={T} icon={Pencil} title="Edit" onClick={() => onEdit(risk)} />}
          {onDelete && <RowAction T={T} icon={Trash2} title="Delete" danger onClick={() => onDelete(risk)} />}
        </RowActions>}
      </td>
    </tr>
  );
}

/* ── Phone layout: one card per risk ──
   The eight-column table needs ~760px; on a phone that meant two visible
   columns and a sideways scroll to find status, owner or the edit button.
   A card keeps every field on screen and gives the actions a real touch
   target. Tapping the card reveals the description and mitigation plan. ── */
function RiskCard({ T, risk, onEdit, onDelete, showProject, index = 0 }) {
  const meta = SEVERITY_META[risk.severity] || SEVERITY_META.medium;
  const [open, setOpen] = useState(false);
  const hasMore = !!(risk.description || risk.mitigation_plan);
  const fact = (k, v) => (
    <div style={{ minWidth: 0 }}>
      <div style={{ ...TYPE.caption, color: T.dim, fontSize: 10.5, textTransform: "uppercase", letterSpacing: 0.4 }}>{k}</div>
      <div style={{ ...TYPE.caption, color: T.textSoft, marginTop: 2 }}>{v}</div>
    </div>
  );
  const iconBtn = { background: "none", border: `1px solid ${T.border}`, borderRadius: R.sm, color: T.muted,
    cursor: "pointer", width: 34, height: 34, display: "inline-flex", alignItems: "center", justifyContent: "center" };
  return (
    <div className="pmo-card-in" style={{ animationDelay: `${Math.min(index, 12) * 45}ms`, position: "relative",
      background: T.surface, border: `1px solid ${T.border}`, borderLeft: `3px solid ${meta.color}`,
      borderRadius: R.md, padding: "12px 12px 12px 14px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "2px 9px", borderRadius: R.pill,
          background: `${meta.color}1E`, color: T.textOf ? T.textOf(meta.color) : meta.color, ...TYPE.caption, fontWeight: 700 }}>
          <span className={risk.severity === "critical" ? "pmo-live-dot" : ""}
            style={{ width: 6, height: 6, borderRadius: "50%", background: meta.color }} />{meta.label}
        </span>
        <span style={{ ...TYPE.caption, color: T.muted, padding: "2px 8px", borderRadius: R.pill,
          border: `1px solid ${T.border}` }}>{STATUS_META[risk.status]?.label || risk.status}</span>
        {(onEdit || onDelete) && (
          <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
            {onEdit && <button className="pmo-focusable" onClick={() => onEdit(risk)} aria-label="Edit risk" style={iconBtn}><Pencil size={14} /></button>}
            {onDelete && <button className="pmo-focusable" onClick={() => onDelete(risk)} aria-label="Delete risk" style={iconBtn}><Trash2 size={14} /></button>}
          </div>
        )}
      </div>
      <div onClick={() => hasMore && setOpen(o => !o)} style={{ cursor: hasMore ? "pointer" : "default" }}>
        <div style={{ ...TYPE.bodySm, color: T.text, fontWeight: 600, marginTop: 8, lineHeight: 1.45 }}>{risk.title}</div>
        {showProject && risk.project_name && (
          <div style={{ ...TYPE.caption, color: T.dim, marginTop: 2 }}>{risk.project_name}</div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 12px", marginTop: 10 }}>
          {fact("Category", CATEGORY_META[risk.category]?.label || "—")}
          {fact("Prob / Impact", `${LEVEL_LABEL[risk.probability] || "—"} / ${LEVEL_LABEL[risk.impact] || "—"}`)}
          {fact("Owner", risk.owner || "—")}
          {fact("Identified", relDate(risk.date_identified))}
        </div>
        {hasMore && (
          open ? (
            <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${T.border}` }}>
              {risk.description && <div style={{ ...TYPE.caption, color: T.textSoft, lineHeight: 1.55 }}>{risk.description}</div>}
              {risk.mitigation_plan && (
                <div style={{ ...TYPE.caption, color: T.textSoft, lineHeight: 1.55, marginTop: risk.description ? 8 : 0 }}>
                  <span style={{ color: T.dim, fontWeight: 700 }}>Mitigation: </span>{risk.mitigation_plan}
                </div>
              )}
            </div>
          ) : (
            <div style={{ ...TYPE.caption, color: T.dim, marginTop: 8, display: "flex", alignItems: "center", gap: 4 }}>
              <ChevronDown size={12} /> Tap for details
            </div>
          )
        )}
      </div>
    </div>
  );
}

/* ── Live severity preview inside the form — updates the instant probability
   or impact changes, so choosing values feels like watching the risk score
   compute itself rather than filling out a form and finding out later. ── */
function SeverityPreview({ T, probability, impact }) {
  const sev = severityOf(probability, impact);
  const meta = SEVERITY_META[sev];
  return (
    <div key={sev} className="pmo-fade-in" style={{
      display: "flex", alignItems: "center", gap: 10, marginBottom: 20,
      padding: "10px 14px", borderRadius: R.md,
      background: `linear-gradient(90deg, ${meta.color}22, ${meta.color}08)`,
      border: `1px solid ${meta.color}44`, transition: `all ${MOTION.base}`,
    }}>
      <span style={{ width: 9, height: 9, borderRadius: "50%", background: meta.color, flexShrink: 0,
        boxShadow: `0 0 12px ${meta.color}` }} />
      <span style={{ ...TYPE.bodySm, color: T.text }}>
        This risk will show as <strong style={{ color: T.textOf ? T.textOf(meta.color) : meta.color }}>{meta.label}</strong> severity
      </span>
    </div>
  );
}

/* ── Add / edit modal ── */
function RiskFormModal({ T, session, supa, risk, projectId, projects, onClose, onSaved }) {
  const [form, setForm] = useState(() => risk ? { ...risk } : {
    project_id: projectId || "", title: "", description: "", category: "technical",
    probability: "medium", impact: "medium", status: "open", owner: "", mitigation_plan: "",
    date_identified: new Date().toISOString().slice(0, 10),
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const inp = { background: T.inputBg, border: `1px solid ${T.inputBorder}`, borderRadius: R.md, padding: "9px 12px",
    fontSize: 13.5, color: T.text, fontFamily: TYPE.body.fontFamily, outline: "none", width: "100%", boxSizing: "border-box" };
  const lbl = { display: "block", fontSize: 11, fontWeight: 700, color: T.muted, letterSpacing: 1, textTransform: "uppercase", marginBottom: 5 };

  const save = async () => {
    setErr(null);
    if (!form.project_id) return setErr("Choose a project.");
    if (!form.title.trim()) return setErr("Give the risk a title.");
    setSaving(true);
    try {
      const payload = { project_id: form.project_id, title: form.title, description: form.description || null,
        category: form.category, probability: form.probability, impact: form.impact, status: form.status,
        owner: form.owner || null, mitigation_plan: form.mitigation_plan || null,
        date_identified: form.date_identified || new Date().toISOString().slice(0, 10),
        date_last_reviewed: new Date().toISOString().slice(0, 10),
        created_by_name: session.username || session.full_name };
      if (risk?.id) {
        await supa(`/rest/v1/project_risks?id=eq.${risk.id}`, { method: "PATCH", body: JSON.stringify(payload) }, session.access_token);
      } else {
        await supa("/rest/v1/project_risks", { method: "POST", body: JSON.stringify(payload) }, session.access_token);
      }
      onSaved();
    } catch (e) { setErr(e.message || "Could not save this risk."); }
    setSaving(false);
  };

  // Wave 2: the shared Dialog (Escape via the shared stack, focus trap, phone sheet).
  return (
    <Dialog T={T} title={risk?.id ? "Edit Risk" : "Add Risk"} icon={ShieldAlert} tone={SEVERITY_META[severityOf(form.probability, form.impact)].color}
      sub="Scored on the 3 x 3 probability x impact matrix" onClose={onClose} escape={!saving} closeOnOutside={!saving} width={560} zIndex={300}
      footer={<>
        <Button T={T} variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
        <GoldButton T={T} onClick={save} disabled={saving} loading={saving}>{saving ? "Saving…" : risk?.id ? "Save Changes" : "Add Risk"}</GoldButton>
      </>}>

        {!projectId && (
          <div style={{ marginBottom: 14 }}>
            <label style={lbl}>Project *</label>
            <Select T={T} value={form.project_id} onChange={e => set("project_id", e.target.value)} style={{ ...inp, cursor: "pointer" }}>
              <option value="">Select a project…</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </div>
        )}
        {AI_ON && canEditPmo(session) && !risk?.id && (
          <Suspense fallback={null}>
            <DraftAI T={T} supa={supa} token={session.access_token} kind="risk" label="Suggest a risk" projectId={form.project_id || undefined}
              disabled={!form.project_id} disabledReason="Choose a project first" fields={RISK_FIELDS} style={{ marginBottom: 14 }}
              saveHint="Nothing is saved until you press Add Risk."
              context={() => `Add Risk form. One simple risk for this project, in the tone of the charters. Answer with labelled lines: Title, Description, Category (one of ${Object.values(CATEGORY_META).map(v => v.label).join(", ")}), Probability (Low, Medium or High), Impact (Low, Medium or High), Mitigation.`}
              onApply={(text, parsed, { pickOption }) => {
                const prev = form, next = { ...form }, filled = [];
                for (const [k, v] of Object.entries(parsed || {})) {
                  const val = k === "category" ? pickOption(v, CATEGORY_META) : (k === "probability" || k === "impact") ? pickOption(v, LEVEL_LABEL) : v;
                  if (val) { next[k] = val; filled.push(RISK_NAMES[k]); }
                }
                if (!filled.length) { next.description = text; filled.push("description"); }
                setForm(next);
                return { undo: () => setForm(prev), note: `Filled ${filled.length > 1 ? filled.slice(0, -1).join(", ") + " and " + filled[filled.length - 1] : filled[0]}. Check before you save.` };
              }} />
          </Suspense>
        )}
        <div style={{ marginBottom: 14 }}>
          <label style={lbl}>Title *</label>
          <input value={form.title} onChange={e => set("title", e.target.value)} placeholder="e.g. Steel price volatility" style={inp} />
        </div>
        <div style={{ marginBottom: 14 }}>
          <label style={lbl}>Description</label>
          <textarea value={form.description || ""} onChange={e => set("description", e.target.value)} rows={2}
            style={{ ...inp, resize: "vertical", fontFamily: TYPE.body.fontFamily }} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: SP.sm, marginBottom: 14 }}>
          <div>
            <label style={lbl}>Category</label>
            <Select T={T} value={form.category} onChange={e => set("category", e.target.value)} style={{ ...inp, cursor: "pointer" }}>
              {Object.entries(CATEGORY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </Select>
          </div>
          <div>
            <label style={lbl}>Status</label>
            <Select T={T} value={form.status} onChange={e => set("status", e.target.value)} style={{ ...inp, cursor: "pointer" }}>
              {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </Select>
          </div>
        </div>
        <MatrixPicker T={T} prob={form.probability} impact={form.impact} onPick={(p, i) => setForm(f => ({ ...f, probability: p, impact: i }))} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: SP.sm, marginBottom: 14 }}>
          <div>
            <label style={lbl}>Probability</label>
            <Select T={T} value={form.probability} onChange={e => set("probability", e.target.value)} style={{ ...inp, cursor: "pointer" }}>
              {Object.entries(LEVEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </div>
          <div>
            <label style={lbl}>Impact</label>
            <Select T={T} value={form.impact} onChange={e => set("impact", e.target.value)} style={{ ...inp, cursor: "pointer" }}>
              {Object.entries(LEVEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </div>
        </div>
        <SeverityPreview T={T} probability={form.probability} impact={form.impact} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: SP.sm, marginBottom: 14 }}>
          <div>
            <label style={lbl}>Owner</label>
            <input value={form.owner || ""} onChange={e => set("owner", e.target.value)} placeholder="Who's watching this risk" style={inp} />
          </div>
          <div>
            {/* The field was always saved, and carried through an edit intact,
                but no input was ever rendered — so it could only ever be the
                date the risk was first typed in. Risks are routinely logged
                after the fact, so it has to be settable. */}
            <label style={lbl}>Date Identified</label>
            <DateField T={T} value={form.date_identified || ""} clearable={false} aria-label="Date identified"
              max={new Date().toISOString().slice(0, 10)}
              onChange={v => set("date_identified", v)} />
          </div>
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={lbl}>Mitigation Plan</label>
          <textarea value={form.mitigation_plan || ""} onChange={e => set("mitigation_plan", e.target.value)} rows={2}
            style={{ ...inp, resize: "vertical", fontFamily: TYPE.body.fontFamily }} />
        </div>

        {err && (
          <div role="alert" style={{ marginBottom: 4, padding: "9px 13px", borderRadius: R.md, background: "rgba(248,113,113,0.1)",
            border: "1px solid rgba(248,113,113,0.3)", color: T.textOf ? T.textOf("#F87171") : "#F87171", ...TYPE.caption }}>{err}</div>
        )}
    </Dialog>
  );
}

/* Wave 2: pick probability and impact by clicking a cell of the 3 x 3 matrix. */
function MatrixPicker({ T, prob, impact, onPick }) {
  const P = ["low", "medium", "high"], I = ["high", "medium", "low"];
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "block", fontSize: 11, fontWeight: 700, color: T.muted, letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>Pick on the matrix</div>
      <div role="radiogroup" aria-label="Probability and impact" style={{ display: "grid", gridTemplateColumns: "56px repeat(3, minmax(0, 1fr))", gap: 4, maxWidth: 360 }}>
        <span />
        {P.map(p => <span key={p} style={{ ...TYPE.caption, fontSize: 10.5, color: T.muted, textAlign: "center" }}>{LEVEL_LABEL[p]}</span>)}
        {I.map(i => (
          <Fragment key={i}>
            <span style={{ ...TYPE.caption, fontSize: 10.5, color: T.muted, display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 4 }}>{LEVEL_LABEL[i]}</span>
            {P.map(p => {
              const sev = severityOf(p, i), c = SEVERITY_META[sev].color, on = p === prob && i === impact;
              return (
                <button key={p + i} type="button" role="radio" aria-checked={on} className="pmo-focusable pmo-btn"
                  aria-label={`Probability ${LEVEL_LABEL[p]}, impact ${LEVEL_LABEL[i]}: ${SEVERITY_META[sev].label}`}
                  onClick={() => onPick(p, i)}
                  style={{ height: 30, borderRadius: R.sm, cursor: "pointer", border: `${on ? 2 : 1}px solid ${on ? (T.mode === "light" ? T.text : "#FFFFFF") : `${c}55`}`,
                    background: on ? `${c}55` : `${c}1A`, color: T.textOf ? T.textOf(c) : c, fontSize: 10.5, fontWeight: 700,
                    boxShadow: on ? `0 4px 12px -4px ${c}AA` : "none", transition: `background ${MOTION.fast}` }}>{on ? SEVERITY_META[sev].label : ""}</button>
              );
            })}
          </Fragment>
        ))}
      </div>
      <div style={{ ...TYPE.caption, fontSize: 10.5, color: T.dim, marginTop: 4, marginLeft: 60 }}>Probability → · Impact ↑</div>
    </div>
  );
}

/* ── Shared data hook ── */
function useRisks(supa, session, projectId) {
  const [risks, setRisks] = useState(null);
  const [err, setErr] = useState(null);
  const load = useCallback(async () => {
    try {
      const filter = projectId ? `&project_id=eq.${projectId}` : "";
      const rows = await supa(`/rest/v1/project_risks_scored?select=*&order=date_identified.desc${filter}`, {}, session.access_token);
      setRisks(Array.isArray(rows) ? rows : []);
    } catch (e) { setErr(e.message); }
  }, [supa, session, projectId]);
  useEffect(() => { load(); }, [load]);
  return [risks, load, err];
}

/* ── Portfolio-wide page ── */
export function RiskRegisterPage({ T, session, supa }) {
  const vp = useViewport();
  const [risks, reload, err] = useRisks(supa, session, null);
  const [projects, setProjects] = useState([]);
  const [modal, setModal] = useState(null);   // null | {} (new) | risk (edit)
  const [confirmDel, setConfirmDel] = useState(null);
  const [activeCell, setActiveCell] = useState(null);
  const [fCategory, setFCategory] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fSev, setFSev] = useState("");     // Wave 2: severity cards in the hero filter the table
  // PMO only — enforced at the database too (risks_write policy), not just
  // hidden here. Viewing stays open to every role; only add/edit/delete narrows.
  const canWrite = canEditPmo(session);

  useEffect(() => {
    supa("/rest/v1/projects?portfolio=eq.capex&select=id,name&order=name.asc", {}, session.access_token)
      .then(r => setProjects(Array.isArray(r) ? r : [])).catch(() => {});
  }, [supa, session]);

  const filtered = useMemo(() => {
    if (!risks) return risks;
    return risks.filter(r =>
      (!activeCell || (r.probability === activeCell.prob && r.impact === activeCell.impact)) &&
      (!fCategory || r.category === fCategory) &&
      (!fStatus || r.status === fStatus));
  }, [risks, activeCell, fCategory, fStatus]);

  const openCount = risks?.filter(r => r.status !== "closed" && r.status !== "mitigated").length ?? 0;
  const criticalCount = risks?.filter(r => r.severity === "critical" && r.status !== "closed").length ?? 0;

  const del = async (r) => {
    await supa(`/rest/v1/project_risks?id=eq.${r.id}`, { method: "DELETE" }, session.access_token);
    setConfirmDel(null); reload();
  };

  const open = (risks || []).filter(r => r.status !== "closed");
  const sevCount = (k) => open.filter(r => r.severity === k).length;
  const nProjects = new Set(open.map(r => r.project_id)).size;
  const shown = filtered && fSev ? filtered.filter(r => r.severity === fSev) : filtered;
  const sevKpi = (k, icon) => ({ label: SEVERITY_META[k].label, value: risks === null ? "—" : String(sevCount(k)),
    sub: fSev === k ? "Showing only these · click to clear" : `${open.length ? Math.round((sevCount(k) / open.length) * 100) : 0}% of risks not closed`,
    icon, color: SEVERITY_META[k].color, meter: open.length ? sevCount(k) / open.length : 0,
    onClick: () => setFSev(v => v === k ? "" : k), selected: fSev === k, "data-sev": k });
  const th = (align) => ({ ...dsTh(T, { align }), top: 0 });

  return (
    <div style={{ flex: 1, minHeight: 0, overflow: "auto", display: "flex", flexDirection: "column" }} className="pmo-scroll">
      <div style={{ padding: `${SP.lg}px ${vp.isCompact ? SP.lg : SP.xl}px ${SP.md}px` }}>
        {/* The page title lives in the top bar (PAGE_TITLES.risks); the hero carries the live counts. */}
        <PageHero T={T} data-tour="risk-header" kicker="Risk Register · across the portfolio" icon={ShieldAlert}
          title={risks === null ? "Loading the register…" : `${openCount} open risk${openCount === 1 ? "" : "s"}, ${criticalCount} critical`}
          sub={risks === null ? null : `${risks.length} risks on record · ${open.length} not closed, on ${nProjects} project${nProjects === 1 ? "" : "s"}`}
          actions={canWrite && <GoldButton T={T} icon={Plus} onClick={() => setModal({})}>Add Risk</GoldButton>}>
          {/* Wave 2: the matrix lives in the hero (dark tokens on the navy band in every mode),
              beside the four severity cards that filter the table. */}
          <WithHeroInk>{(ink) => (
          <div style={{ display: "grid", gridTemplateColumns: vp.isCompact ? "1fr" : "minmax(280px, 340px) minmax(0, 1fr)", gap: vp.isCompact ? SP.md : SP.lg, alignItems: "start" }}>
            <div style={{ padding: SP.md, borderRadius: R.lg, background: ink.panel, border: `1px solid ${ink.panelBorder}` }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 8 }}>
                <span style={{ ...TYPE.label, color: ink.fg }}>Risk matrix</span>
                <span style={{ ...TYPE.caption, color: ink.fgSoft, marginLeft: "auto" }}>{activeCell ? <button type="button" className="pmo-focusable" onClick={() => setActiveCell(null)}
                  style={{ background: "none", border: 0, padding: 0, cursor: "pointer", color: ink.onDark ? "#E0A94A" : (T.goldText || T.gold), ...TYPE.caption, fontWeight: 600 }}>Clear matrix filter</button> : "Click a cell to filter"}</span>
              </div>
              {risks === null ? <div style={{ ...TYPE.caption, color: ink.fgSoft }}>Loading…</div> : (
                <RiskMatrix T={T.mode === "light" && ink.onDark ? DK : T} risks={risks} activeCell={activeCell}
                  onCellClick={(c) => setActiveCell(prev => prev && c && prev.prob === c.prob && prev.impact === c.impact ? null : c)} />
              )}
            </div>
            {/* Desktop: always a 2 x 2 the height of the matrix (one row of four left a wide empty band). */}
            <div style={{ display: "grid", gap: vp.isCompact ? SP.sm : SP.md,
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
              {[sevKpi("critical", AlertTriangle), sevKpi("high", ShieldAlert), sevKpi("medium", Shield), sevKpi("low", Shield)]
                .map((k, i) => <KCard key={k.label} T={T} compact={vp.isCompact} index={i} {...k} />)}
            </div>
          </div>
          )}</WithHeroInk>
        </PageHero>
      </div>

      {err && <div style={{ padding: `0 ${SP.xl}px`, color: T.textOf(T.danger), ...TYPE.bodySm }}>{err}</div>}

      <div style={{ padding: `0 ${vp.isCompact ? SP.lg : SP.xl}px ${SP.lg}px` }}>
        {/* overflow: clip (not hidden) keeps the rounded corners without making
            the card a scroll container, so the header row can stick to the page. */}
        <div data-tour="risk-table" style={{ ...dsTableVars(T), background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.lg, boxShadow: T.shadow, overflow: "clip", minWidth: 0 }}>
          <div style={{ padding: `${SP.sm}px ${SP.lg}px`, borderBottom: `1px solid ${T.border}`, display: "flex",
            alignItems: "center", gap: SP.sm, flexWrap: "wrap" }}>
            <Select T={T} size="sm" value={fCategory} onChange={e => setFCategory(e.target.value)} active={!!fCategory}>
              <option value="">All Categories</option>
              {Object.entries(CATEGORY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </Select>
            <Select T={T} size="sm" value={fStatus} onChange={e => setFStatus(e.target.value)} active={!!fStatus}>
              <option value="">All Statuses</option>
              {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </Select>
            {(activeCell || fSev) && (
              <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
                {activeCell && <button type="button" className="pmo-focusable ds-chip" onClick={() => setActiveCell(null)} title="Clear the matrix filter"
                  style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 9px", borderRadius: R.pill, cursor: "pointer", ...TYPE.caption, fontWeight: 600,
                    border: `1px solid ${T.gold}66`, background: `${T.gold}1A`, color: T.goldText || T.gold }}>
                  {LEVEL_LABEL[activeCell.prob]} probability · {LEVEL_LABEL[activeCell.impact]} impact <X size={11} /></button>}
                {fSev && <button type="button" className="pmo-focusable ds-chip" onClick={() => setFSev("")} title="Show every severity"
                  style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 9px", borderRadius: R.pill, cursor: "pointer", ...TYPE.caption, fontWeight: 600,
                    border: `1px solid ${T.gold}66`, background: `${T.gold}1A`, color: T.goldText || T.gold }}>
                  {SEVERITY_META[fSev].label} only <X size={11} /></button>}
              </span>
            )}
            <span data-tour="risk-count" style={{ ...TYPE.caption, color: T.muted, marginLeft: "auto" }}>
              {shown ? `${shown.length} of ${risks?.length ?? 0}` : ""}
            </span>
          </div>
          {vp.isCompact ? (
            <div style={{ display: "flex", flexDirection: "column", gap: SP.sm, padding: SP.md }}>
              {shown === null ? (
                <div style={{ padding: SP.xl, textAlign: "center", ...TYPE.caption, color: T.dim }}>Loading…</div>
              ) : shown.length === 0 ? (
                <EmptyState T={T} icon={ShieldAlert} compact title={risks.length === 0 ? "No risks logged yet" : "Nothing matches these filters"}
                  message={risks.length === 0 ? "Risks from the charters appear here once they are logged." : "Clear a filter above to see more risks."} />
              ) : shown.map((r, i) => (
                <RiskCard key={r.id} T={T} risk={r} showProject index={i}
                  onEdit={canWrite ? () => setModal(r) : null}
                  onDelete={canWrite ? () => setConfirmDel(r) : null} />
              ))}
            </div>
          ) : (
          <div>
            {/* No inner scroll box: the table grows and the page scrolls (a fixed
                520 px box left the bottom of the page empty). */}
            <table className="ds-table" style={{ width: "100%", tableLayout: "fixed" }}>
              <colgroup>
                <col style={{ width: 104 }} /><col /><col style={{ width: 118 }} /><col style={{ width: 136 }} />
                <col style={{ width: 108 }} /><col style={{ width: 140 }} /><col style={{ width: 96 }} /><col style={{ width: 76 }} />
              </colgroup>
              <thead>
                <tr>
                  {["Severity", "Risk", "Category", "Prob / Impact", "Status", "Owner", "Identified", ""].map(h => (
                    <th key={h} style={th(h === "" ? "right" : "left")}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown === null ? (
                  <tr><td colSpan={8} style={{ padding: SP.xl, textAlign: "center", ...TYPE.caption, color: T.dim }}>Loading…</td></tr>
                ) : shown.length === 0 ? (
                  <tr><td colSpan={8} style={{ padding: SP.lg }}>
                    <EmptyState T={T} icon={ShieldAlert} compact title={risks.length === 0 ? "No risks logged yet" : "Nothing matches these filters"}
                      message={risks.length === 0 ? "Risks from the charters appear here once they are logged." : "Clear a filter above to see more risks."} />
                  </td></tr>
                ) : shown.map((r, i) => (
                  <RegisterRow key={r.id} T={T} risk={r} index={i}
                    onEdit={canWrite ? () => setModal(r) : null}
                    onDelete={canWrite ? () => setConfirmDel(r) : null} />
                ))}
              </tbody>
            </table>
          </div>
          )}
        </div>
      </div>

      {modal !== null && (
        <RiskFormModal T={T} session={session} supa={supa} risk={modal.id ? modal : null}
          projects={projects}
          onClose={() => setModal(null)} onSaved={() => { setModal(null); reload(); }} />
      )}
      {confirmDel && (
        <ConfirmDeleteRisk T={T} risk={confirmDel} onCancel={() => setConfirmDel(null)} onConfirm={() => del(confirmDel)} />
      )}
    </div>
  );
}

/* ── Per-project tab ── */
export function ProjectRisksPanel({ T, session, supa, projectId, canWrite }) {
  const vp = useViewport();
  const [risks, reload, err] = useRisks(supa, session, projectId);
  const [modal, setModal] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [cell, setCell] = useState(null);      // mini-matrix filter { prob, impact } (Wave 2)

  const del = async (r) => {
    await supa(`/rest/v1/project_risks?id=eq.${r.id}`, { method: "DELETE" }, session.access_token);
    setConfirmDel(null); reload();
  };

  // Wave 2: header with a severity bar, a mini 3x3 matrix (click a cell to filter) and risk cards.
  const live = (risks || []).filter(r => r.status !== "closed");
  const bySev = ["critical", "high", "medium", "low"].map(k => ({ k, n: (risks || []).filter(r => (r.severity || "medium") === k).length }));
  const shown = (risks || []).filter(r => !cell || (r.probability === cell.prob && r.impact === cell.impact && r.status !== "closed"));
  const topSev = bySev.find(x => x.n > 0);
  const addBtn = canWrite && risks?.length > 0 && (
    <GoldButton T={T} size="sm" icon={Plus} onClick={() => setModal({})}>Add Risk</GoldButton>
  );

  return (
    <div style={{ padding: vp.isCompact ? `${SP.md}px 0` : SP.lg, ...dsTableVars(T) }}>
      {risks?.length > 0 ? (
        <SectionHead T={T} icon={ShieldAlert} color={topSev ? SEVERITY_META[topSev.k].color : T.warning}
          title={`${risks.length} risk${risks.length === 1 ? "" : "s"} logged`}
          insight={<span style={{ display: "inline-flex", flexDirection: "column", gap: 5, width: "100%", maxWidth: 420 }}>
            <span>{bySev.filter(x => x.n).map(x => `${x.n} ${SEVERITY_META[x.k].label.toLowerCase()}`).join(" · ")}
              {live.length !== risks.length ? ` · ${risks.length - live.length} closed` : ""}</span>
            <span aria-hidden="true" style={{ display: "flex", height: 5, borderRadius: R.pill, overflow: "hidden",
              background: T.mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(16,42,71,0.08)" }}>
              {bySev.filter(x => x.n).map(x => <span key={x.k} className="ds-grow" style={{ width: `${x.n / risks.length * 100}%`, background: SEVERITY_META[x.k].color }} />)}
            </span>
          </span>}
          right={addBtn} />
      ) : (
        // Same heading as the filled tab (review: the empty one was an uppercase micro-label).
        <SectionHead T={T} icon={ShieldAlert} color={T.warning} title={risks === null ? "Risks" : "0 risks logged"} />
      )}

      {err && <div style={{ ...TYPE.bodySm, color: T.textOf(T.danger), marginBottom: SP.md }}>{err}</div>}

      {risks === null ? (
        <div style={{ ...TYPE.caption, color: T.dim }}>Loading…</div>
      ) : risks.length === 0 ? (
        <div data-empty="risks" style={{ background: T.surfaceRaised, borderRadius: R.lg, border: `1px dashed ${T.borderStrong}` }}>
          <EmptyState T={T} icon={Shield} tone={T.warning} compact
            title="No risks logged yet"
            message="What could delay this project or push it over budget, how likely it is, and what is being done about it. One clear risk is better than many vague ones."
            action={canWrite ? (
              <GoldButton T={T} size="sm" icon={Plus} onClick={() => setModal({})}>Add Risk</GoldButton>) : null} />
        </div>
      ) : vp.isCompact ? (
        <div style={{ display: "flex", flexDirection: "column", gap: SP.sm }}>
          {risks.map((r, i) => (
            <RiskCard key={r.id} T={T} risk={r} index={i}
              onEdit={canWrite ? () => setModal(r) : null}
              onDelete={canWrite ? () => setConfirmDel(r) : null} />
          ))}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "220px minmax(0, 1fr)", gap: SP.lg, alignItems: "start" }}>
          <MiniMatrix T={T} risks={risks} cell={cell} onCell={setCell} />
          <div style={{ display: "grid", gap: SP.sm, gridTemplateColumns: "repeat(auto-fill, minmax(min(360px, 100%), 1fr))" }}>
            {shown.map((r, i) => (
              <ProjectRiskTile key={r.id} T={T} risk={r} index={i}
                onEdit={canWrite ? () => setModal(r) : null}
                onDelete={canWrite ? () => setConfirmDel(r) : null} />
            ))}
          </div>
        </div>
      )}

      {modal !== null && (
        <RiskFormModal T={T} session={session} supa={supa} risk={modal.id ? modal : null}
          projectId={projectId} projects={[]} onClose={() => setModal(null)} onSaved={() => { setModal(null); reload(); }} />
      )}
      {confirmDel && (
        <ConfirmDeleteRisk T={T} risk={confirmDel} onCancel={() => setConfirmDel(null)} onConfirm={() => del(confirmDel)} />
      )}
    </div>
  );
}

/* ── Project tab only (Wave 2): mini 3x3 matrix with a dot per open risk; click a cell to filter the cards. ── */
function MiniMatrix({ T, risks, cell, onCell }) {
  const IMPACTS = ["high", "medium", "low"], PROBS = ["low", "medium", "high"];
  return (
    <div data-risk-mini="" style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.lg, padding: "12px 12px 10px" }}>
      <div style={{ ...TYPE.label, fontSize: 9.5, color: T.dim, marginBottom: 8 }}>Probability × impact</div>
      <div style={{ display: "grid", gridTemplateColumns: "16px repeat(3, 1fr)", gap: 4 }}>
        {IMPACTS.map(impact => [
          <div key={"l" + impact} style={{ ...TYPE.caption, fontSize: 9, color: T.dim, writingMode: "vertical-rl", transform: "rotate(180deg)",
            display: "flex", alignItems: "center", justifyContent: "center" }}>{LEVEL_LABEL[impact][0]}</div>,
          ...PROBS.map(prob => {
            const sev = severityOf(prob, impact), meta = SEVERITY_META[sev];
            const rs = risks.filter(r => r.probability === prob && r.impact === impact && r.status !== "closed");
            const on = cell && cell.prob === prob && cell.impact === impact;
            return (
              <button key={prob + impact} type="button" className="pmo-focusable" disabled={!rs.length}
                aria-pressed={on} title={`${meta.label}: ${LEVEL_LABEL[prob]} probability, ${LEVEL_LABEL[impact]} impact · ${rs.length} open`}
                onClick={() => onCell(on ? null : { prob, impact })}
                style={{ aspectRatio: "1 / 1", borderRadius: R.sm, padding: 4, cursor: rs.length ? "pointer" : "default",
                  border: `1.5px solid ${on ? T.text : rs.length ? meta.color + "66" : "transparent"}`,
                  background: rs.length ? `${meta.color}33` : `${meta.color}12`,
                  display: "flex", flexWrap: "wrap", alignContent: "center", justifyContent: "center", gap: 3 }}>
                {rs.slice(0, 6).map(r => <span key={r.id} className={sev === "critical" ? "pmo-live-dot" : undefined}
                  style={{ width: 8, height: 8, borderRadius: "50%", background: meta.color, boxShadow: `0 0 8px ${meta.color}99` }} />)}
              </button>
            );
          }),
        ])}
        <div />
        {PROBS.map(p => <div key={"b" + p} style={{ ...TYPE.caption, fontSize: 9, color: T.dim, textAlign: "center" }}>{LEVEL_LABEL[p]}</div>)}
      </div>
      <div style={{ ...TYPE.caption, fontSize: 10, color: T.dim, marginTop: 6, textAlign: "center" }}>
        {cell ? <button type="button" onClick={() => onCell(null)} className="pmo-focusable"
          style={{ background: "none", border: 0, color: T.textOf ? T.textOf(T.gold) : T.gold, cursor: "pointer", font: "inherit", fontWeight: 700 }}>Show all risks</button>
          : "Probability →  ·  impact ↑"}
      </div>
    </div>
  );
}

/* ── Project tab only (Wave 2): risk card with severity edge, the mitigation line in view,
   owner avatar and how long ago it was identified; edit / delete on hover. ── */
function ProjectRiskTile({ T, risk, onEdit, onDelete, index = 0 }) {
  const meta = SEVERITY_META[risk.severity] || SEVERITY_META.medium;
  const tone = (c) => (T.textOf ? T.textOf(c) : c);
  const ageDays = risk.date_identified ? Math.floor((Date.now() - new Date(risk.date_identified).getTime()) / 86400000) : null;
  const ageC = ageDays == null ? T.dim : ageDays > 60 ? tone(DATA.warning) : T.muted;
  const chip = (t, c) => <span style={{ ...TYPE.caption, color: c || T.muted, padding: "1px 8px", borderRadius: R.pill, border: `1px solid ${T.border}`, whiteSpace: "nowrap" }}>{t}</span>;
  return (
    <div className="pmo-card-in ds-tr" style={{ animationDelay: `${Math.min(index, 12) * 45}ms`, position: "relative", minWidth: 0,
      background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.md, padding: "12px 14px 12px 16px",
      boxShadow: `inset 3px 0 0 ${meta.color}`, display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "2px 9px", borderRadius: R.pill,
          background: `${meta.color}1E`, color: tone(meta.color), ...TYPE.caption, fontWeight: 700 }}>
          <span className={risk.severity === "critical" ? "pmo-live-dot" : ""} style={{ width: 6, height: 6, borderRadius: "50%", background: meta.color }} />{meta.label}
        </span>
        {chip(STATUS_META[risk.status]?.label || risk.status)}
        {CATEGORY_META[risk.category] && chip(CATEGORY_META[risk.category].label)}
        {(onEdit || onDelete) && <span style={{ marginLeft: "auto" }}><RowActions T={T}>
          {onEdit && <RowAction T={T} icon={Pencil} title="Edit risk" onClick={() => onEdit(risk)} />}
          {onDelete && <RowAction T={T} icon={Trash2} title="Delete risk" danger onClick={() => onDelete(risk)} />}
        </RowActions></span>}
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, color: T.text, lineHeight: 1.4 }}>{risk.title}</div>
      {risk.description && <div style={{ ...TYPE.caption, color: T.textSoft, lineHeight: 1.55 }}>{risk.description}</div>}
      <div style={{ ...TYPE.caption, lineHeight: 1.55, padding: "6px 10px", borderRadius: R.sm,
        background: risk.mitigation_plan ? `${DATA.positive}12` : "transparent", border: `1px ${risk.mitigation_plan ? "solid" : "dashed"} ${risk.mitigation_plan ? DATA.positive + "44" : T.border}`,
        color: risk.mitigation_plan ? T.textSoft : T.dim }}>
        <span style={{ fontWeight: 700, color: risk.mitigation_plan ? tone(DATA.positive) : T.dim }}>Mitigation: </span>
        {risk.mitigation_plan || "none recorded yet"}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: "auto" }}>
        <span aria-hidden="true" style={{ width: 24, height: 24, borderRadius: "50%", flexShrink: 0, display: "inline-flex", alignItems: "center",
          justifyContent: "center", fontSize: 10, fontWeight: 800, color: "#fff", background: risk.owner ? (T.blue || "#185078") : T.border }}>
          {risk.owner ? nameInitials(risk.owner, "?") : "?"}</span>
        <span style={{ ...TYPE.caption, color: T.textSoft }}>{risk.owner || "No owner"}</span>
        <span style={{ ...TYPE.caption, color: T.dim }}>· P {LEVEL_LABEL[risk.probability] || "—"} / I {LEVEL_LABEL[risk.impact] || "—"}</span>
        {ageDays != null && <span title={`Identified ${relDate(risk.date_identified)}`} style={{ marginLeft: "auto", ...TYPE.caption, color: ageC,
          padding: "1px 8px", borderRadius: R.pill, background: ageDays > 60 ? DATA.warning + "1A" : "transparent", border: `1px solid ${ageDays > 60 ? DATA.warning + "55" : T.border}` }}>
          {ageDays === 0 ? "logged today" : `logged ${ageDays < 30 ? `${ageDays}d` : ageDays < 365 ? `${Math.round(ageDays / 30)} mo` : `${(ageDays / 365).toFixed(1)} y`} ago`}</span>}
      </div>
    </div>
  );
}

function ConfirmDeleteRisk({ T, risk, onCancel, onConfirm }) {
  // Wave 2: the shared Dialog (Escape, focus trap, phone sheet).
  return (
    <Dialog T={T} title="Delete this risk?" icon={AlertTriangle} tone={T.danger || "#E5484D"} onClose={onCancel} width={420} zIndex={310}
      footer={<>
        <Button T={T} variant="ghost" onClick={onCancel}>Cancel</Button>
        <button className="pmo-focusable pmo-btn" onClick={onConfirm}
          style={{ padding: "8px 16px", borderRadius: R.sm, border: "none", background: "#DC2626",
            color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: 13 }}>Delete</button>
      </>}>
      <div style={{ ...TYPE.bodySm, color: T.text }}>Delete "<strong>{risk.title}</strong>"? This can't be undone.</div>
    </Dialog>
  );
}
