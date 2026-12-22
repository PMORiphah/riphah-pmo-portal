// Payments Made in the project windows: always the total (net) of the project's itemised payments, never typed.
// A new payment is added here; the total on the project follows it (PMO, 22 Dec 2026).
import { useState, useEffect } from "react";
import { Plus, Lock } from "lucide-react";
import { TYPE, SP, R, FONT } from "./theme.js";
import { Button } from "./ui.jsx";
import { DateField, toast, fmtDMY } from "./ds.jsx";
import { MoneyField } from "./formFields.jsx";
import { toNumber } from "./projectDefaults.js";

const cents = (v) => Math.round((Number(v) || 0) * 100);
const PKR = (v) => Number(v || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });

export function ProjectPayments({ T, session, supa, project, onTotal, inputStyle }) {
  const [rows, setRows] = useState(null), [err, setErr] = useState(null), [add, setAdd] = useState(false), [busy, setBusy] = useState(false);
  const blank = { paid_on: "", payee: "", particulars: "", gross: "", tax: "" };
  const [f, setRaw] = useState(blank);
  const setF = (v) => { setErr(null); setRaw(v); };
  const read = () => supa(`/rest/v1/project_payments?project_id=eq.${project.id}&select=id,paid_on,payee,particulars,gross,tax,net&order=paid_on.desc.nullslast`, {}, session.access_token);
  useEffect(() => { let on = true; read().then((r) => on && setRows(r || [])).catch((e) => on && setErr(e.message)); return () => { on = false; }; }, [project.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const netOf = (r) => (r.net ?? (Number(r.gross) || 0) - (Number(r.tax) || 0));
  const total = (list) => list.reduce((s, r) => s + cents(netOf(r)), 0) / 100;
  const saved = Number(project.payments_made) || 0;
  const shown = rows && rows.length ? total(rows) : saved;
  const gross = toNumber(f.gross), tax = toNumber(f.tax), net = Math.max(0, (cents(gross) - cents(tax)) / 100);
  const bad = !gross ? "Enter the amount." : tax > gross ? "Tax is more than the amount." : !f.paid_on ? "Choose the payment date." : null;

  const save = async () => {
    if (bad) return setErr(bad);
    setErr(null); setBusy(true);
    try {
      await supa("/rest/v1/project_payments", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ project_id: project.id, paid_on: f.paid_on,
        payee: f.payee.trim() || null, particulars: f.particulars.trim() || null, gross, tax: f.tax === "" ? null : tax, net, source: "Entered in the portal" }) }, session.access_token);
      const list = await read(), t = rows?.length ? total(list || []) : saved + net;   // an amount recorded before itemising is kept
      await supa(`/rest/v1/projects?id=eq.${project.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ payments_made: t }) }, session.access_token);
      setRows(list); setF(blank); setAdd(false); onTotal?.(t);
      toast({ tone: "success", message: `Payment of PKR ${PKR(net)} added` });
    } catch (e) { if (!e?.refusalShown) setErr(String(e.message || e)); }
    setBusy(false);
  };
  const lbl = { ...TYPE.label, display: "block", color: T.muted, marginBottom: 5 };
  return (
    <div data-payments="" style={{ border: `1px solid ${T.border}`, borderRadius: R.md, padding: SP.md, background: T.surfaceRaised }}>
      <div style={{ display: "flex", alignItems: "center", gap: SP.md, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 180px", minWidth: 0 }}>
          <div style={{ ...TYPE.label, color: T.muted, display: "flex", alignItems: "center", gap: 5 }}><Lock size={11} aria-hidden="true" /> Payments Made</div>
          <div data-payments-total="" style={{ ...TYPE.metricSm, color: T.text, marginTop: 3 }}>PKR {PKR(shown)}</div>
          <div style={{ ...TYPE.caption, color: T.muted, marginTop: 2 }}>
            {rows == null && !err ? "Reading the payments…" : rows?.length ? `Total of ${rows.length} payment${rows.length === 1 ? "" : "s"}, after tax${rows[0].paid_on ? ` · latest ${fmtDMY(rows[0].paid_on)}` : ""}` : saved > 0 ? "Recorded on the project, without itemised payments" : "No payments recorded yet"}</div>
        </div>
        {!add && <Button T={T} size="sm" variant="ghost" icon={Plus} onClick={() => { setErr(null); setAdd(true); }}>Add a payment</Button>}
      </div>
      {add && (
        <div style={{ marginTop: SP.md, paddingTop: SP.md, borderTop: `1px solid ${T.border}`, display: "grid", gap: SP.sm }}>
          <div style={{ display: "grid", gap: SP.md, gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
            <div><label style={lbl}>Date paid</label><DateField T={T} value={f.paid_on} onChange={(v) => setF((x) => ({ ...x, paid_on: v }))} aria-label="Date paid" max={new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10)} /></div>
            <div><label style={lbl}>Amount before tax</label><MoneyField T={T} value={f.gross} onChange={(v) => setF((x) => ({ ...x, gross: v }))} readable={(n) => `PKR ${PKR(n)}`} inputStyle={inputStyle} aria-label="Amount before tax" /></div>
            <div><label style={lbl}>Tax deducted</label><MoneyField T={T} value={f.tax} onChange={(v) => setF((x) => ({ ...x, tax: v }))} readable={(n) => `PKR ${PKR(n)}`} inputStyle={inputStyle} aria-label="Tax deducted" /></div>
          </div>
          <div style={{ display: "grid", gap: SP.md, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
            <div><label style={lbl}>Paid to</label><input value={f.payee} onChange={(e) => setF((x) => ({ ...x, payee: e.target.value }))} style={inputStyle} aria-label="Paid to" /></div>
            <div><label style={lbl}>What for</label><input value={f.particulars} onChange={(e) => setF((x) => ({ ...x, particulars: e.target.value }))} style={inputStyle} aria-label="What for" /></div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: SP.sm, flexWrap: "wrap" }}>
            <span style={{ ...TYPE.bodySm, color: T.textSoft, flex: "1 1 160px" }}>Counts as <b style={{ color: T.text, font: `700 13px ${FONT.body}` }}>PKR {PKR(net)}</b> after tax. Saved straight away.</span>
            <Button T={T} size="sm" variant="ghost" onClick={() => { setAdd(false); setErr(null); }} disabled={busy}>Cancel</Button>
            <Button T={T} size="sm" variant="primary" onClick={save} loading={busy}>Add payment</Button>
          </div>
        </div>)}
      {err && <div role="alert" style={{ ...TYPE.bodySm, color: T.textOf(T.danger), marginTop: SP.sm }}>{err}</div>}
    </div>
  );
}
