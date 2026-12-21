import { useState, useEffect, useCallback } from "react";
import { TrendingUp, Plus, Pencil, Trash2, X } from "lucide-react";
import { TYPE, SP, R, MOTION, DATA } from "./theme.js";
import { Select, EmptyState, Button } from "./ui.jsx";
import { useNear } from "./presence.jsx";
import { Dialog, GoldButton, DateField, SectionHead, fmtM } from "./ds.jsx";
import { brandSerif } from "./brandSerif.js";

/* ═══════════════════════════════════════════════════════════════════════════
   BENEFITS REALIZED

   The counterpart to Lessons Learned. A lesson records what the project
   taught; a benefit records what it actually delivered — the case for having
   spent the money. Kept in its own table rather than as a flavour of lesson,
   because the fields genuinely differ: a benefit has a value, a date it was
   realized, and evidence, none of which a lesson has.

   Access matches lessons_learned exactly: PMO writes, PMO and Guest read,
   project managers see neither. Enforced in RLS, not just here.
   ═══════════════════════════════════════════════════════════════════════════ */

const BENEFIT_CATEGORY_META = {
  cost_saving: { label: "Cost Saving",  color: "#22C4A8" },
  time_saving: { label: "Time Saving",  color: "#5BC0EF" },
  capacity:    { label: "Capacity",     color: "#5B8DEF" },
  quality:     { label: "Quality",      color: "#C97BDE" },
  compliance:  { label: "Compliance",   color: "#D8B04A" },
  stakeholder: { label: "Stakeholder",  color: "#EF7B9E" },
  other:       { label: "Other",        color: "#8FA3BF" },
};
const BENEFIT_STATUS_META = {
  realized: { label: "Realized",          color: "#22C55E" },
  partial:  { label: "Partially realized", color: "#E8A63C" },
  expected: { label: "Expected",          color: "#8FA3BF" },
};

function relDate(iso) {
  if (!iso) return "—";
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (d === 0) return "today";
  if (d === 1) return "yesterday";
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
const fmtDate = (d) => d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : null;
const fmtPKR  = (n) => (n == null || n === "") ? null
  : parseFloat(n).toLocaleString("en-PK", { maximumFractionDigits: 0 });

/* ── One benefit card (Wave 2: the value in the display face, status as a pill, category edge) ── */
function BenefitCard({ T, benefit, index, showProject, onOpen }) {
  const near = useNear();
  const meta = BENEFIT_CATEGORY_META[benefit.category] || BENEFIT_CATEGORY_META.other;
  const st   = BENEFIT_STATUS_META[benefit.status] || BENEFIT_STATUS_META.realized;
  const [hover, setHover] = useState(false);
  const preview = (benefit.description || benefit.measure || "");
  const tone = (c) => (T.textOf ? T.textOf(c) : c);
  return (
    <div ref={near} className="pmo-near pmo-card-in pmo-focusable" role="button" tabIndex={0} onClick={() => onOpen(benefit)}
      onKeyDown={(e) => { if (e.key === "Enter") onOpen(benefit); }}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        "--near-light": `${meta.color}16`,
        padding: "14px 16px 14px 18px", borderRadius: R.lg, cursor: "pointer", position: "relative",
        border: `1px solid ${hover ? `${meta.color}55` : T.border}`,
        background: T.surface, marginBottom: 10, boxSizing: "border-box",
        animationDelay: `${Math.min(index, 12) * 45}ms`,
        transform: hover ? "translateY(-2px)" : "translateY(0)",
        boxShadow: `inset 3px 0 0 ${st.color}, ${hover ? `0 8px 20px -8px ${meta.color}44` : T.shadow}`,
        transition: `transform ${MOTION.base}, box-shadow ${MOTION.base}, border-color ${MOTION.base}`,
      }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "2px 9px", borderRadius: R.pill,
          background: `${meta.color}1E`, color: tone(meta.color), ...TYPE.caption, fontWeight: 700 }}>
          {meta.label}
        </span>
        <span style={{ ...TYPE.caption, fontWeight: 700, color: tone(st.color), padding: "1px 8px", borderRadius: R.pill,
          border: `1px solid ${st.color}55` }}>{st.label}</span>
        {showProject && (
          <>
            <span style={{ ...TYPE.caption, color: T.dim }}>·</span>
            <span style={{ ...TYPE.caption, color: T.dim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {benefit.project_name}
            </span>
          </>
        )}
        <span style={{ ...TYPE.caption, color: T.dim, marginLeft: "auto" }}>{relDate(benefit.created_at)}</span>
      </div>
      <div style={{ display: "flex", alignItems: "flex-start", gap: SP.md }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ ...TYPE.bodySm, fontSize: 13.5, color: T.text, fontWeight: 600, marginBottom: 4 }}>{benefit.title}</div>
          {preview && (
            <div style={{ ...TYPE.caption, color: T.textSoft, lineHeight: 1.5 }}>
              {preview.length > 160 ? preview.slice(0, 157) + "…" : preview}
            </div>
          )}
          {benefit.realized_on && (
            <div style={{ ...TYPE.caption, color: T.dim, marginTop: 6 }}>Realized {fmtDate(benefit.realized_on)}</div>
          )}
        </div>
        {fmtPKR(benefit.value_pkr) && (
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <div style={{ fontFamily: brandSerif(), fontSize: 19, fontWeight: 600, lineHeight: 1.1, color: tone(DATA.positive),
              fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }} title={`PKR ${fmtPKR(benefit.value_pkr)}`}>{fmtPKR(benefit.value_pkr)}</div>
            <div style={{ ...TYPE.caption, color: T.dim }}>PKR value</div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Full detail view (shared Dialog, Wave 2) ── */
function BenefitDetailModal({ T, benefit, canWrite, onClose, onEdit, onDelete }) {
  const meta = BENEFIT_CATEGORY_META[benefit.category] || BENEFIT_CATEGORY_META.other;
  const st   = BENEFIT_STATUS_META[benefit.status] || BENEFIT_STATUS_META.realized;
  const tone = (c) => (T.textOf ? T.textOf(c) : c);
  const FIELDS = [
    ["What the benefit is", benefit.description],
    ["How it was measured", benefit.measure],
    ["Value (PKR)",         fmtPKR(benefit.value_pkr)],
    ["Realized on",         fmtDate(benefit.realized_on)],
  ].filter(([, v]) => v);

  return (
    <Dialog T={T} title={benefit.title} icon={TrendingUp} tone={DATA.positive} onClose={onClose} width={560} zIndex={310}
      sub={<span style={{ display: "inline-flex", gap: 8, flexWrap: "wrap" }}>
        <span style={{ padding: "1px 9px", borderRadius: R.pill, background: `${meta.color}1E`, color: tone(meta.color), fontWeight: 700 }}>{meta.label}</span>
        <span style={{ color: tone(st.color), fontWeight: 700 }}>{st.label}</span></span>}
      footer={canWrite ? <>
        <Button T={T} variant="ghost" icon={Trash2} onClick={() => onDelete(benefit)} style={{ color: tone(DATA.danger) }}>Delete</Button>
        <span style={{ flex: 1 }} />
        <Button T={T} variant="ghost" icon={Pencil} onClick={() => onEdit(benefit)}>Edit</Button>
      </> : null}>
        {FIELDS.length === 0 ? (
          <div style={{ ...TYPE.caption, color: T.dim, marginBottom: 16 }}>No further detail was recorded.</div>
        ) : FIELDS.map(([label, value]) => (
          <div key={label} style={{ marginBottom: 14 }}>
            <div style={{ ...TYPE.label, color: T.muted, marginBottom: 4 }}>{label}</div>
            <div style={{ ...TYPE.bodySm, color: T.text, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{value}</div>
          </div>
        ))}
        <div style={{ ...TYPE.caption, color: T.dim, marginTop: 16, paddingTop: 12, borderTop: `1px solid ${T.border}` }}>
          Logged by {benefit.logged_by_name || "—"} · {relDate(benefit.created_at)}
        </div>
    </Dialog>
  );
}

/* ── Add / edit ── */
function BenefitFormModal({ T, session, supa, benefit, projectId, onClose, onSaved }) {
  const [form, setForm] = useState(() => benefit ? { ...benefit } : {
    project_id: projectId || "", title: "", category: "cost_saving", status: "realized",
    description: "", measure: "", value_pkr: "", realized_on: "",
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const inp = { background: T.inputBg, border: `1px solid ${T.inputBorder}`, borderRadius: R.md, padding: "9px 12px",
    fontSize: 13.5, color: T.text, fontFamily: TYPE.body.fontFamily, outline: "none", width: "100%", boxSizing: "border-box" };
  const lbl = { display: "block", ...TYPE.label, color: T.muted, marginBottom: 5 };
  const ta  = { ...inp, resize: "vertical", fontFamily: TYPE.body.fontFamily, minHeight: 60 };

  const save = async () => {
    setErr(null);
    if (!form.project_id) return setErr("No project on this benefit.");
    if (!form.title.trim()) return setErr("Give the benefit a title.");
    if (form.value_pkr !== "" && form.value_pkr != null && isNaN(parseFloat(form.value_pkr))) {
      return setErr("Value must be a number, or left blank.");
    }
    setSaving(true);
    try {
      const payload = {
        project_id: form.project_id, title: form.title,
        category: form.category, status: form.status,
        description: form.description || null,
        measure: form.measure || null,
        value_pkr: (form.value_pkr === "" || form.value_pkr == null) ? null : parseFloat(form.value_pkr),
        realized_on: form.realized_on || null,
        logged_by_name: session.username || session.full_name,
      };
      if (benefit?.id) {
        await supa(`/rest/v1/benefits_realized?id=eq.${benefit.id}`, { method: "PATCH", body: JSON.stringify(payload) }, session.access_token);
      } else {
        await supa("/rest/v1/benefits_realized", { method: "POST", body: JSON.stringify(payload) }, session.access_token);
      }
      onSaved();
    } catch (e) { setErr(e.message || "Could not save this benefit."); }
    setSaving(false);
  };

  return (
    <Dialog T={T} title={benefit?.id ? "Edit Benefit" : "Add Benefit Realized"} icon={TrendingUp} tone={DATA.positive}
      onClose={onClose} escape={!saving} closeOnOutside={!saving} width={560} zIndex={310}
      footer={<>
        <Button T={T} variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
        <GoldButton T={T} onClick={save} loading={saving} disabled={saving}>{benefit?.id ? "Save Changes" : "Add Benefit"}</GoldButton>
      </>}>
        <div style={{ marginBottom: 14 }}>
          <label style={lbl}>Title *</label>
          <input value={form.title} onChange={e => set("title", e.target.value)}
            placeholder="e.g. Lab throughput up 40% after refit" style={inp} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: SP.sm, marginBottom: 14 }}>
          <div>
            <label style={lbl}>Category</label>
            <Select T={T} value={form.category} onChange={e => set("category", e.target.value)} style={{ ...inp, cursor: "pointer" }}>
              {Object.entries(BENEFIT_CATEGORY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </Select>
          </div>
          <div>
            <label style={lbl}>Status</label>
            <Select T={T} value={form.status} onChange={e => set("status", e.target.value)} style={{ ...inp, cursor: "pointer" }}>
              {Object.entries(BENEFIT_STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </Select>
          </div>
        </div>
        <div style={{ marginBottom: 14 }}>
          <label style={lbl}>What the benefit is</label>
          <textarea value={form.description || ""} onChange={e => set("description", e.target.value)} rows={2} style={ta} />
        </div>
        <div style={{ marginBottom: 14 }}>
          <label style={lbl}>How it was measured</label>
          <textarea value={form.measure || ""} onChange={e => set("measure", e.target.value)} rows={2} style={ta}
            placeholder="Evidence, baseline, or the figure it was compared against" />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: SP.sm, marginBottom: 6 }}>
          <div>
            <label style={lbl}>Value (PKR)</label>
            <input value={form.value_pkr ?? ""} onChange={e => set("value_pkr", e.target.value)}
              inputMode="decimal" placeholder="Optional" style={inp} />
          </div>
          <div>
            <label style={lbl}>Realized on</label>
            <DateField T={T} value={form.realized_on || ""} onChange={v => set("realized_on", v)} aria-label="Realized on" />
          </div>
        </div>

        {err && (
          <div style={{ marginTop: 12, padding: "9px 13px", borderRadius: R.md, background: `${DATA.danger}1A`,
            border: `1px solid ${DATA.danger}4D`, color: tone(DATA.danger), ...TYPE.caption }}>{err}</div>
        )}
    </Dialog>
  );
  function tone(c) { return T.textOf ? T.textOf(c) : c; }
}

function ConfirmDeleteBenefit({ T, benefit, onCancel, onConfirm }) {
  return (
    <Dialog T={T} title="Delete this benefit?" icon={Trash2} tone={DATA.danger} onClose={onCancel} width={400} zIndex={320}
      footer={<>
        <Button T={T} variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button T={T} variant="danger" onClick={onConfirm}>Delete</Button>
      </>}>
      <div style={{ ...TYPE.bodySm, color: T.text }}>
        Delete "<strong>{benefit.title}</strong>"? This can't be undone.
      </div>
    </Dialog>
  );
}

function useBenefits(supa, session, projectId) {
  const [benefits, setBenefits] = useState(null);
  const [err, setErr] = useState(null);
  const load = useCallback(async () => {
    try {
      const filter = projectId ? `&project_id=eq.${projectId}` : "";
      const rows = await supa(`/rest/v1/benefits_realized_full?select=*&order=created_at.desc${filter}`, {}, session.access_token);
      setBenefits(Array.isArray(rows) ? rows : []);
    } catch (e) { setErr(e.message); }
  }, [supa, session, projectId]);
  useEffect(() => { load(); }, [load]);
  return [benefits, load, err];
}

/* ── Per-project panel ── */
export function ProjectBenefitsPanel({ T, session, supa, projectId, canWrite }) {
  const [benefits, reload, err] = useBenefits(supa, session, projectId);
  const [modal, setModal] = useState(null);
  const [detail, setDetail] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  const del = async (b) => {
    await supa(`/rest/v1/benefits_realized?id=eq.${b.id}`, { method: "DELETE" }, session.access_token);
    setConfirmDel(null); setDetail(null); reload();
  };

  // Summary (Wave 2): Realized / Partial / Expected bar and the value recorded, in the display face.
  const list = benefits || [];
  const counts = Object.keys(BENEFIT_STATUS_META).map(k => ({ k, n: list.filter(b => (b.status || "realized") === k).length }));
  const value = list.reduce((m, b) => m + (parseFloat(b.value_pkr) || 0), 0);
  const addBtn = canWrite && list.length > 0 && <GoldButton T={T} size="sm" icon={Plus} onClick={() => setModal({})}>Add Benefit</GoldButton>;

  return (
    <div>
      <SectionHead T={T} icon={TrendingUp} color={DATA.positive} title="Benefits Realized"
        insight={`${list.length} benefit${list.length === 1 ? "" : "s"} recorded`} right={addBtn} />

      {list.length > 0 && (
        <div data-benefits-summary="" style={{ display: "flex", alignItems: "center", gap: SP.lg, flexWrap: "wrap", marginBottom: SP.md,
          padding: "12px 16px", borderRadius: R.lg, background: T.surface, border: `1px solid ${T.border}` }}>
          {value > 0 && (
            <div>
              <div style={{ fontFamily: brandSerif(), fontSize: 26, fontWeight: 600, lineHeight: 1.05, color: T.textOf ? T.textOf(DATA.positive) : DATA.positive,
                fontVariantNumeric: "tabular-nums" }} title={`PKR ${fmtPKR(value)}`}>{fmtM(value, { prefix: "PKR " })}</div>
              <div style={{ ...TYPE.caption, color: T.dim }}>value recorded</div>
            </div>
          )}
          <div style={{ flex: "1 1 200px", minWidth: 0 }}>
            <div aria-hidden="true" style={{ display: "flex", height: 7, borderRadius: R.pill, overflow: "hidden",
              background: T.mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(16,42,71,0.08)" }}>
              {counts.filter(c => c.n).map((c, i) => <span key={c.k} className="ds-grow" style={{ width: `${c.n / list.length * 100}%`,
                background: BENEFIT_STATUS_META[c.k].color, animationDelay: `${i * 120}ms` }} />)}
            </div>
            <div style={{ display: "flex", gap: SP.md, flexWrap: "wrap", marginTop: 6 }}>
              {counts.map(c => (
                <span key={c.k} style={{ ...TYPE.caption, color: c.n ? T.textSoft : T.dim, display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 7, height: 7, borderRadius: R.pill, background: BENEFIT_STATUS_META[c.k].color }} />
                  {c.n} {BENEFIT_STATUS_META[c.k].label.toLowerCase()}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {err && <div style={{ ...TYPE.bodySm, color: T.textOf(T.danger), marginBottom: SP.md }}>{err}</div>}

      {benefits === null ? (
        <div style={{ ...TYPE.caption, color: T.dim }}>Loading…</div>
      ) : benefits.length === 0 ? (
        <div data-empty="benefits" style={{ background: T.surfaceRaised, borderRadius: R.lg, border: `1px dashed ${T.borderStrong}` }}>
          <EmptyState T={T} icon={TrendingUp} tone="#22C4A8" compact
            title="No benefits recorded yet"
            message="The results this project delivers once it is in use: savings, income, time saved or a better service, with the value where it can be measured."
            action={canWrite ? (
              <GoldButton T={T} size="sm" icon={Plus} onClick={() => setModal({})}>Add Benefit</GoldButton>) : null} />
        </div>
      ) : benefits.map((b, i) => (
        <BenefitCard key={b.id} T={T} benefit={b} index={i} showProject={false} onOpen={setDetail} />
      ))}

      {detail && (
        <BenefitDetailModal T={T} benefit={detail} canWrite={canWrite}
          onClose={() => setDetail(null)}
          onEdit={(b) => { setDetail(null); setModal(b); }}
          onDelete={(b) => setConfirmDel(b)} />
      )}
      {modal !== null && (
        <BenefitFormModal T={T} session={session} supa={supa} benefit={modal.id ? modal : null}
          projectId={projectId} onClose={() => setModal(null)}
          onSaved={() => { setModal(null); reload(); }} />
      )}
      {confirmDel && (
        <ConfirmDeleteBenefit T={T} benefit={confirmDel}
          onCancel={() => setConfirmDel(null)} onConfirm={() => del(confirmDel)} />
      )}
    </div>
  );
}
