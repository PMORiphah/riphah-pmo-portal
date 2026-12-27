// Quick update: the few fields that change day to day (stage, money moved, % complete, dates), from the Projects
// list. Everything else stays in Edit project (PMO, 22 Dec 2026).
import { useState } from "react";
import { Zap } from "lucide-react";
import { TYPE, SP, STAGE_META } from "./theme.js";
import { Button, Modal, useViewport } from "./ui.jsx";
import { DateField, toast } from "./ds.jsx";
import { MoneyField, PercentField, StageTips } from "./formFields.jsx";
import { ProjectPayments } from "./ProjectPayments.jsx";
import { changedOnly, stageHelp, toNumber } from "./projectDefaults.js";

const STAGES = ["pdd_not_submitted", "identified", "df_review", "ed_review", "mt_review", "approved", "closed"];
const today = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);   // Pakistan
const read = (n) => `PKR ${n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : Math.round(n / 1e3) + "K"}`;

export function QuickUpdate({ T, session, supa, project, pills, onSaved, onClose, onFull }) {
  const vp = useViewport();
  const p = project;
  const [f, setF] = useState({ workflow_stage: p.workflow_stage, pct_complete: p.pct_complete || 0, bac: p.bac || 0, amount_released: p.amount_released || 0,
    budget_release_date: p.budget_release_date || "", actual_cost: p.actual_cost || 0, actual_start_date: p.actual_start_date || "",
    actual_end_date: p.actual_end_date || "", pcd_received_date: p.pcd_received_date || "", df_recommended_amount: p.df_recommended_amount || 0 });
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null), [paid, setPaid] = useState(false), [draft, setDraft] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  // The database sets the actual start to a new release date; show it here before saving (and the stored one again
  // when the stored release date is picked back).
  const setRelease = (v) => setF((x) => ({ ...x, budget_release_date: v, ...(v ? { actual_start_date: v === p.budget_release_date ? p.actual_start_date || "" : v } : {}) }));
  const help = stageHelp(f, today());
  const closing = f.workflow_stage === "closed";
  const payload = changedOnly({ workflow_stage: f.workflow_stage, pct_complete: toNumber(f.pct_complete), bac: toNumber(f.bac), amount_released: toNumber(f.amount_released),
    budget_release_date: f.budget_release_date || null, actual_cost: toNumber(f.actual_cost), actual_start_date: f.actual_start_date || null,
    actual_end_date: f.actual_end_date || null, pcd_received_date: f.pcd_received_date || null }, p);
  const n = Object.keys(payload).length;
  const close = () => (paid ? onSaved() : onClose());                 // a payment was already saved: refresh the list

  const draftFirst = () => setErr("A payment is typed but not added yet. Press Add payment or Cancel in the Payments Made box first.");

  const save = async () => {
    if (draft) return draftFirst();
    if (!n) return close();
    setErr(null); setBusy(true);
    try {
      await supa(`/rest/v1/projects?id=eq.${p.id}`, { method: "PATCH", body: JSON.stringify(payload), headers: { Prefer: "return=minimal" } }, session.access_token);
      toast({ tone: "success", message: `${p.name} updated` });
      onSaved();
    } catch (e) { if (!e?.refusalShown) setErr(String(e.message || e)); }
    setBusy(false);
  };

  const inp = { background: T.inputBg, border: `1px solid ${T.inputBorder}`, borderRadius: 8, padding: "9px 11px", fontSize: vp.isCompact ? 16 : 13, color: T.text,
    fontFamily: TYPE.body.fontFamily, outline: "none", width: "100%", boxSizing: "border-box" };
  const lbl = { ...TYPE.label, display: "block", color: T.muted, marginBottom: 5 };
  const grid = { display: "grid", gap: SP.md, gridTemplateColumns: vp.isCompact ? "minmax(0,1fr)" : "repeat(3, minmax(0,1fr))", alignItems: "start" };
  const money = (k, label, same) => (
    <div><label style={lbl}>{label}</label><MoneyField T={T} value={f[k]} onChange={(v) => set(k, v)} same={same} readable={read} inputStyle={inp} aria-label={label} data-qu={k} /></div>);
  const date = (k, label, on = (v) => set(k, v)) => (
    <div data-qu={k}><label style={lbl}>{label}</label><DateField T={T} value={f[k]} onChange={on} aria-label={label} /></div>);

  return (
    <Modal T={T} onClose={busy ? undefined : close} width={720} icon={Zap} title="Quick update" sub={`${p.code && p.code !== "-" ? p.code + " · " : ""}${p.name}`} data-quick-update=""
      footer={<>
        <Button T={T} variant="ghost" onClick={() => (draft ? draftFirst() : onFull(f, paid))} disabled={busy}>All fields</Button>
        <span style={{ flex: 1 }} />
        <Button T={T} variant="ghost" onClick={close} disabled={busy}>Cancel</Button>
        <Button T={T} variant="gold" onClick={save} loading={busy} disabled={!n && !paid && !draft}>{n ? `Save ${n} change${n === 1 ? "" : "s"}` : paid ? "Done" : "No changes yet"}</Button>
      </>}>
      <div style={{ display: "grid", gap: SP.lg }}>
        {err && <div role="alert" style={{ ...TYPE.bodySm, color: T.textOf(T.danger) }}>{err}</div>}
        <div data-qu="stage"><label style={lbl}>Stage</label>
          {pills({ label: "Stage", value: f.workflow_stage, onPick: (v) => set("workflow_stage", v), items: STAGES.map((k) => [k, STAGE_META[k].label, STAGE_META[k].color]) })}</div>
        <StageTips T={T} help={help} onApply={(s) => setF((x) => ({ ...x, ...s }))} />
        <div style={grid}>
          {money("bac", "BAC (approved)", [{ label: "DF", value: toNumber(f.df_recommended_amount) }])}
          {money("amount_released", "Amount Released", [{ label: "BAC", value: toNumber(f.bac) }])}
          {date("budget_release_date", "Budget Released Date", setRelease)}
        </div>
        <ProjectPayments T={T} session={session} supa={supa} project={p} inputStyle={inp} onTotal={() => setPaid(true)} onDraft={(v) => { setDraft(v); if (!v) setErr(null); }} />
        <div style={{ display: "grid", gap: SP.lg, gridTemplateColumns: vp.isCompact ? "minmax(0,1fr)" : "minmax(0,2fr) minmax(0,1fr)", alignItems: "start" }}>
          <div data-qu="pct_complete"><label style={lbl}>% Complete</label><PercentField T={T} value={f.pct_complete} onChange={(v) => set("pct_complete", v)} /></div>
          {money("actual_cost", "Actual Cost")}
        </div>
        <div style={grid}>
          {date("actual_start_date", "Actual Start Date")}
          {(closing || f.actual_end_date) && date("actual_end_date", "Actual End Date")}
          {(closing || f.pcd_received_date) && date("pcd_received_date", "PCD Receiving Date")}
        </div>
      </div>
    </Modal>
  );
}
