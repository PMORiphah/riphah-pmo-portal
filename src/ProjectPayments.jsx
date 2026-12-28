// Payments Made in the project windows: always the total (net) of the project's itemised payments, never typed.
// A new payment is added here; the total on the project follows it (PMO, 22 Dec 2026).
import { useState, useEffect, useRef } from "react";
import { Plus, Lock } from "lucide-react";
import { TYPE, SP, R, FONT } from "./theme.js";
import { Button } from "./ui.jsx";
import { DateField, toast, fmtDMY } from "./ds.jsx";
import { MoneyField } from "./formFields.jsx";
import { toNumber } from "./projectDefaults.js";

const cents = (v) => Math.round((Number(v) || 0) * 100);
const PKR = (v) => Number(v || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });

/** onDraft(true) while a payment is typed but not added yet, so the window does not save past it. */
export function ProjectPayments({ T, session, supa, project, onTotal, onDraft, inputStyle }) {
  const [rows, setRows] = useState(null), [err, setErr] = useState(null), [add, setAdd] = useState(false), [busy, setBusy] = useState(false);
  const blank = { paid_on: "", payee: "", particulars: "", gross: "", tax: "" };
  const [f, setRaw] = useState(blank);
  const setF = (v) => { setErr(null); setRaw(v); };
  const [made, setMade] = useState(Number(project.payments_made) || 0);
  const [owed, setOwed] = useState(null);           // a stored payment whose project total is still to be saved: { before }
  const payId = useRef(null);                       // the same id for a repeated try, so a payment is never stored twice
  const read = async () => {
    const [list, p] = await Promise.all([
      supa(`/rest/v1/project_payments?project_id=eq.${project.id}&select=id,paid_on,payee,particulars,gross,tax,net&order=paid_on.desc.nullslast`, {}, session.access_token),
      supa(`/rest/v1/projects?id=eq.${project.id}&select=payments_made`, {}, session.access_token)]);
    return { list: list || [], made: Number(p?.[0]?.payments_made ?? project.payments_made) || 0 };
  };
  useEffect(() => { let on = true; read().then((r) => { if (on) { setRows(r.list); setMade(r.made); } }).catch((e) => on && setErr(e.message)); return () => { on = false; }; }, [project.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const typed = add && Object.values(f).some((v) => String(v).trim() !== "");
  useEffect(() => { onDraft?.(typed); }, [typed]); // eslint-disable-line react-hooks/exhaustive-deps
  const netOf = (r) => (r.net ?? (Number(r.gross) || 0) - (Number(r.tax) || 0));
  const total = (list) => list.reduce((s, r) => s + cents(netOf(r)), 0) / 100;
  // What the project held before its payments were itemised; it stays in the total.
  const beyond = (sum, list) => Math.max(0, cents(sum) - cents(total(list))) / 100;
  const before = owed ? owed.before : beyond(made, rows || []);
  const shown = rows ? (cents(total(rows)) + cents(before)) / 100 : made;
  const gross = toNumber(f.gross), tax = toNumber(f.tax), net = Math.max(0, (cents(gross) - cents(tax)) / 100);
  const bad = !gross ? "Enter the amount." : tax > gross ? "Tax is more than the amount." : !f.paid_on ? "Choose the payment date." : null;

  const save = async () => {
    if (bad) return setErr(bad);
    setErr(null); setBusy(true);
    try {
      const id = payId.current ||= crypto.randomUUID(), now = await read(), held = beyond(now.made, now.list.filter((r) => r.id !== id));
      const row = { id, project_id: project.id, paid_on: f.paid_on, payee: f.payee.trim() || null, particulars: f.particulars.trim() || null, gross, tax: f.tax === "" ? null : tax, net, source: "Entered in the portal" };
      await supa("/rest/v1/project_payments", { method: "POST", headers: { Prefer: "return=minimal,resolution=merge-duplicates" }, body: JSON.stringify(row) }, session.access_token);
      // The payment is stored: only the project's total is left.
      payId.current = null; setRows([row, ...now.list.filter((r) => r.id !== id)]); setOwed({ before: held }); setF(blank); setAdd(false); onTotal?.();
      toast({ tone: "success", message: `Payment of PKR ${PKR(net)} added` });
      await saveTotal(held);
    } catch (e) { if (!e?.refusalShown) setErr(String(e.message || e)); }
    setBusy(false);
  };
  const saveTotal = async (held) => {
    setErr(null); setBusy(true);
    try {
      const { list } = await read(), t = (cents(total(list)) + cents(held)) / 100;
      await supa(`/rest/v1/projects?id=eq.${project.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ payments_made: t }) }, session.access_token);
      setRows(list); setMade(t); setOwed(null); onTotal?.(t);
    } catch { setErr("The payment is saved, but the project's total is not updated yet. Press Update the total."); }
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
            {rows == null && !err ? "Reading the payments…" : rows?.length ? `Total of ${rows.length} payment${rows.length === 1 ? "" : "s"}, after tax${rows[0].paid_on ? ` · latest ${fmtDMY(rows[0].paid_on)}` : ""}${before > 0 ? ` · includes PKR ${PKR(before)} recorded without itemised payments` : ""}` : made > 0 ? "Recorded on the project, without itemised payments" : "No payments recorded yet"}</div>
        </div>
        {owed ? <Button T={T} size="sm" variant="primary" onClick={() => saveTotal(owed.before)} loading={busy}>Update the total</Button>
          : !add && <Button T={T} size="sm" variant="ghost" icon={Plus} onClick={() => { setErr(null); setAdd(true); }}>Add a payment</Button>}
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
