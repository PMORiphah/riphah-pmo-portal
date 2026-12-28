import { useState, useEffect, useCallback, lazy, Suspense } from "react";
import { Lightbulb, Plus, Pencil, Trash2, X } from "lucide-react";
import { TYPE, SP, R, MOTION, DATA, BRAND } from "./theme.js";
import { Select, EmptyState, Button } from "./ui.jsx";
import { useNear } from "./presence.jsx";
import { Dialog, GoldButton, SectionHead, goldText } from "./ds.jsx";
import { canEditPmo } from "./headView.js";
import { AI_ON } from "./aiFlags.js";
// Super AI (preview only): "Draft from project" in the lesson form, PMO only. Lazy, so production never loads it.
const DraftAI = AI_ON ? lazy(() => import("./ai/DraftAI.jsx")) : null;
const LESSON_FIELDS = { title: ["Title", "Lesson"], category: ["Category"], phase: ["Phase"], what_happened: ["What happened"],
  what_went_well: ["What went well", "Went well"], what_went_wrong: ["What went wrong", "Went wrong"],
  recommendation: ["Recommendation", "Recommendation for future projects", "Recommendations"] };
const LESSON_NAMES = { title: "title", category: "category", phase: "phase", what_happened: "what happened", what_went_well: "what went well",
  what_went_wrong: "what went wrong", recommendation: "recommendation" };

/* ═══════════════════════════════════════════════════════════════════════════
   LESSONS LEARNED

   Fundamentally a knowledge base, not a live status board — its whole value
   is being searchable across the portfolio so a future PM planning a
   similar project can find "has anyone dealt with this before?" Built
   portfolio-wide first, with a lighter per-project panel, matching the
   original plan.

   Same access pattern as Risk Register's original design and everything
   else in the portal: PMO and Guest see the whole portfolio, a PM sees
   their own assigned projects. Add/edit is PMO plus a PM on their own
   projects — the answer agreed for both features together at the outset,
   unaffected by Risk Register's later, separate narrowing to PMO-only.
   ═══════════════════════════════════════════════════════════════════════════ */

const CATEGORY_META = {
  process:       { label: "Process",            color: "#5B8DEF" },
  technical:     { label: "Technical",           color: "#22C4A8" },
  vendor:        { label: "Vendor / Contractor", color: "#D8B04A" },
  budget:        { label: "Budget",              color: "#E8A63C" },
  schedule:      { label: "Schedule",            color: "#C97BDE" },
  communication: { label: "Communication",       color: "#5BC0EF" },
  stakeholder:   { label: "Stakeholder",         color: "#EF7B9E" },
};
const PHASE_META = {
  planning:  { label: "Planning" },
  execution: { label: "Execution" },
  closeout:  { label: "Closeout" },
};

function relDate(iso) {
  if (!iso) return "—";
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (d === 0) return "today";
  if (d === 1) return "yesterday";
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// A short, honest preview of whichever field actually has content — a
// lesson might only have a recommendation, or only a "what went wrong",
// so this picks the first non-empty one rather than assuming one exists.
function previewOf(l) {
  const text = l.recommendation || l.what_went_wrong || l.what_went_well || l.what_happened || "";
  return text.length > 160 ? text.slice(0, 157) + "…" : text;
}

/* ── One lesson card ── */
function LessonCard({ T, lesson, index, showProject, onOpen, hidePhase }) {
  const near = useNear();
  const meta = CATEGORY_META[lesson.category];
  const [hover, setHover] = useState(false);
  return (
    <div ref={near} className="pmo-near pmo-card-in" onClick={() => onOpen(lesson)}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        "--near-light": `${meta.color}16`,
        padding: "14px 16px", borderRadius: R.lg, cursor: "pointer",
        border: `1px solid ${hover ? `${meta.color}55` : T.border}`,
        background: T.surface, marginBottom: 10,
        animationDelay: `${Math.min(index, 12) * 45}ms`,
        transform: hover ? "translateY(-2px)" : "translateY(0)",
        boxShadow: hover ? `0 8px 20px -8px ${meta.color}44` : T.shadow,
        transition: `transform ${MOTION.base}, box-shadow ${MOTION.base}, border-color ${MOTION.base}`,
      }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "2px 9px", borderRadius: R.pill,
          background: `${meta.color}1E`, color: T.textOf ? T.textOf(meta.color) : meta.color, ...TYPE.caption, fontWeight: 700 }}>
          {meta.label}
        </span>
        {!hidePhase && <span style={{ ...TYPE.caption, color: T.dim }}>{PHASE_META[lesson.phase]?.label}</span>}
        {showProject && (
          <>
            <span style={{ ...TYPE.caption, color: T.dim }}>·</span>
            <span style={{ ...TYPE.caption, color: T.dim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {lesson.project_name}
            </span>
          </>
        )}
        <span style={{ ...TYPE.caption, color: T.dim, marginLeft: "auto" }}>{relDate(lesson.created_at)}</span>
      </div>
      <div style={{ ...TYPE.bodySm, fontSize: 13.5, color: T.text, fontWeight: 600, marginBottom: 4 }}>{lesson.title}</div>
      {(() => {
        // Wave 2: the recommendation (the part a future project acts on) as a gold quote line; else the first note.
        const other = lesson.what_went_wrong || lesson.what_went_well || lesson.what_happened || "";
        const cut = (t) => t.length > 160 ? t.slice(0, 157) + "…" : t;
        return (<>
          {lesson.recommendation && other && <div style={{ ...TYPE.caption, color: T.textSoft, lineHeight: 1.5 }}>{cut(other)}</div>}
          {lesson.recommendation ? (
            <div style={{ marginTop: other ? 8 : 2, padding: "2px 0 2px 10px", borderLeft: `2px solid ${BRAND.gold}`,
              ...TYPE.caption, fontSize: 12, color: T.text, lineHeight: 1.5, fontStyle: "italic" }}>
              <span style={{ fontStyle: "normal", fontWeight: 700, color: goldText(T) }}>Next time: </span>{cut(lesson.recommendation)}
            </div>
          ) : previewOf(lesson) && <div style={{ ...TYPE.caption, color: T.textSoft, lineHeight: 1.5 }}>{previewOf(lesson)}</div>}
        </>);
      })()}
    </div>
  );
}

/* ── Full detail view, with edit/delete when authorized ── */
function LessonDetailModal({ T, lesson, canWrite, onClose, onEdit, onDelete }) {
  const meta = CATEGORY_META[lesson.category];
  const FIELDS = [
    ["What happened", lesson.what_happened],
    ["What went well", lesson.what_went_well],
    ["What went wrong", lesson.what_went_wrong],
    ["Recommendation for future projects", lesson.recommendation],
  ];
  return (
    <Dialog T={T} title={lesson.title} icon={Lightbulb} tone={BRAND.gold} onClose={onClose} width={560} zIndex={300}
      sub={<span style={{ display: "inline-flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ padding: "1px 9px", borderRadius: R.pill, background: `${meta.color}1E`, color: T.textOf ? T.textOf(meta.color) : meta.color, fontWeight: 700 }}>{meta.label}</span>
        <span>{PHASE_META[lesson.phase]?.label}</span>
        <span>· {lesson.project_name} · {lesson.logged_by_name || "PMO"} · {relDate(lesson.created_at)}</span></span>}
      footer={canWrite ? <>
        <Button T={T} variant="ghost" icon={Trash2} onClick={() => onDelete(lesson)} style={{ color: T.textOf ? T.textOf(DATA.danger) : DATA.danger }}>Delete</Button>
        <span style={{ flex: 1 }} />
        <Button T={T} variant="ghost" icon={Pencil} onClick={() => onEdit(lesson)}>Edit</Button>
      </> : null}>
        {FIELDS.filter(([, v]) => v).map(([label, value]) => (
          <div key={label} style={{ marginBottom: 16 }}>
            <div style={{ ...TYPE.label, color: label.startsWith("Recommendation") ? goldText(T) : T.muted, marginBottom: 5 }}>{label}</div>
            <div style={{ ...TYPE.bodySm, color: T.textSoft, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{value}</div>
          </div>
        ))}
    </Dialog>
  );
}

/* ── Add / edit form ── */
function LessonFormModal({ T, session, supa, lesson, projectId, projects, onClose, onSaved }) {
  const [form, setForm] = useState(() => lesson ? { ...lesson } : {
    project_id: projectId || "", title: "", category: "process", phase: "execution",
    what_happened: "", what_went_well: "", what_went_wrong: "", recommendation: "",
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const inp = { background: T.inputBg, border: `1px solid ${T.inputBorder}`, borderRadius: R.md, padding: "9px 12px",
    fontSize: 13.5, color: T.text, fontFamily: TYPE.body.fontFamily, outline: "none", width: "100%", boxSizing: "border-box" };
  const lbl = { display: "block", ...TYPE.label, color: T.muted, marginBottom: 5 };
  const ta = { ...inp, resize: "vertical", fontFamily: TYPE.body.fontFamily, minHeight: 60 };

  const save = async () => {
    setErr(null);
    if (!form.project_id) return setErr("Choose a project.");
    if (!form.title.trim()) return setErr("Give the lesson a title.");
    setSaving(true);
    try {
      const payload = { project_id: form.project_id, title: form.title, category: form.category, phase: form.phase,
        what_happened: form.what_happened || null, what_went_well: form.what_went_well || null,
        what_went_wrong: form.what_went_wrong || null, recommendation: form.recommendation || null,
        logged_by_name: session.username || session.full_name };
      if (lesson?.id) {
        await supa(`/rest/v1/lessons_learned?id=eq.${lesson.id}`, { method: "PATCH", body: JSON.stringify(payload) }, session.access_token);
      } else {
        await supa("/rest/v1/lessons_learned", { method: "POST", body: JSON.stringify(payload) }, session.access_token);
      }
      onSaved();
    } catch (e) { setErr(e.message || "Could not save this lesson."); }
    setSaving(false);
  };

  return (
    <Dialog T={T} title={lesson?.id ? "Edit Lesson" : "Add Lesson Learned"} icon={Lightbulb} tone={BRAND.gold}
      onClose={onClose} escape={!saving} closeOnOutside={!saving} width={560} zIndex={310}
      footer={<>
        <Button T={T} variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
        <GoldButton T={T} onClick={save} loading={saving} disabled={saving}>{lesson?.id ? "Save Changes" : "Add Lesson"}</GoldButton>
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
        {AI_ON && canEditPmo(session) && (
          <Suspense fallback={null}>
            <DraftAI T={T} supa={supa} token={session.access_token} kind="lesson" label="Draft from project" projectId={form.project_id || undefined}
              disabled={!form.project_id} disabledReason="Choose a project first" fields={LESSON_FIELDS} style={{ marginBottom: 14 }}
              saveHint={`Nothing is saved until you press ${lesson?.id ? "Save Changes" : "Add Lesson"}.`}
              context={() => `Lessons-learned form. Answer with labelled lines: Title, Category (one of ${Object.values(CATEGORY_META).map(v => v.label).join(", ")}), Phase (one of ${Object.values(PHASE_META).map(v => v.label).join(", ")}), What happened, What went well, What went wrong, Recommendation.`}
              onApply={(text, parsed, { pickOption }) => {
                const prev = form, next = { ...form }, filled = [];
                for (const [k, v] of Object.entries(parsed || {})) {
                  const val = k === "category" ? pickOption(v, CATEGORY_META) : k === "phase" ? pickOption(v, PHASE_META) : v;
                  if (val) { next[k] = val; filled.push(LESSON_NAMES[k]); }
                }
                if (!filled.length) { next.what_happened = text; filled.push("what happened"); }
                setForm(next);
                return { undo: () => setForm(prev), note: `Filled ${filled.length > 1 ? filled.slice(0, -1).join(", ") + " and " + filled[filled.length - 1] : filled[0]}. Check before you save.` };
              }} />
          </Suspense>
        )}
        <div style={{ marginBottom: 14 }}>
          <label style={lbl}>Title *</label>
          <input value={form.title} onChange={e => set("title", e.target.value)} placeholder="e.g. Early contractor engagement paid off" style={inp} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: SP.sm, marginBottom: 14 }}>
          <div>
            <label style={lbl}>Category</label>
            <Select T={T} value={form.category} onChange={e => set("category", e.target.value)} style={{ ...inp, cursor: "pointer" }}>
              {Object.entries(CATEGORY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </Select>
          </div>
          <div>
            <label style={lbl}>Phase</label>
            <Select T={T} value={form.phase} onChange={e => set("phase", e.target.value)} style={{ ...inp, cursor: "pointer" }}>
              {Object.entries(PHASE_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </Select>
          </div>
        </div>
        <div style={{ marginBottom: 14 }}>
          <label style={lbl}>What Happened</label>
          <textarea value={form.what_happened || ""} onChange={e => set("what_happened", e.target.value)} rows={2} style={ta} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: SP.sm, marginBottom: 14 }}>
          <div>
            <label style={lbl}>What Went Well</label>
            <textarea value={form.what_went_well || ""} onChange={e => set("what_went_well", e.target.value)} rows={2} style={ta} />
          </div>
          <div>
            <label style={lbl}>What Went Wrong</label>
            <textarea value={form.what_went_wrong || ""} onChange={e => set("what_went_wrong", e.target.value)} rows={2} style={ta} />
          </div>
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={lbl}>Recommendation for Future Projects</label>
          <textarea value={form.recommendation || ""} onChange={e => set("recommendation", e.target.value)} rows={2} style={ta} />
        </div>

        {err && (
          <div style={{ padding: "9px 13px", borderRadius: R.md, background: `${DATA.danger}1A`,
            border: `1px solid ${DATA.danger}4D`, color: T.textOf ? T.textOf(DATA.danger) : DATA.danger, ...TYPE.caption }}>{err}</div>
        )}
    </Dialog>
  );
}

function ConfirmDeleteLesson({ T, lesson, onCancel, onConfirm }) {
  return (
    <Dialog T={T} title="Delete this lesson?" icon={Trash2} tone={DATA.danger} onClose={onCancel} width={400} zIndex={320}
      footer={<>
        <Button T={T} variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button T={T} variant="danger" onClick={onConfirm}>Delete</Button>
      </>}>
      <div style={{ ...TYPE.bodySm, color: T.text }}>Delete "<strong>{lesson.title}</strong>"? This can't be undone.</div>
    </Dialog>
  );
}

/* ── Shared data hook ── */
function useLessons(supa, session, projectId) {
  const [lessons, setLessons] = useState(null);
  const [err, setErr] = useState(null);
  const load = useCallback(async () => {
    try {
      const filter = projectId ? `&project_id=eq.${projectId}` : "";
      const rows = await supa(`/rest/v1/lessons_learned_full?select=*&order=created_at.desc${filter}`, {}, session.access_token);
      setLessons(Array.isArray(rows) ? rows : []);
    } catch (e) { setErr(e.message); }
  }, [supa, session, projectId]);
  useEffect(() => { load(); }, [load]);
  return [lessons, load, err];
}

/* ── Per-project panel ── */
export function ProjectLessonsPanel({ T, session, supa, projectId, canWrite }) {
  const [lessons, reload, err] = useLessons(supa, session, projectId);
  const [modal, setModal] = useState(null);
  const [detail, setDetail] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  const del = async (l) => {
    await supa(`/rest/v1/lessons_learned?id=eq.${l.id}`, { method: "DELETE" }, session.access_token);
    setConfirmDel(null); setDetail(null); reload();
  };

  return (
    // Padding and width are the parent's job now: this panel sits in one half
    // of the Lessons/Benefits grid, so a maxWidth here would strand it.
    <div>
      <SectionHead T={T} icon={Lightbulb} color={BRAND.gold} title="Lessons Learned"
        insight={`${lessons?.length ?? 0} lesson${lessons?.length === 1 ? "" : "s"} logged`}
        right={canWrite && lessons?.length > 0 && <GoldButton T={T} size="sm" icon={Plus} onClick={() => setModal({})}>Add Lesson</GoldButton>} />

      {err && <div style={{ ...TYPE.bodySm, color: T.textOf(T.danger), marginBottom: SP.md }}>{err}</div>}

      {lessons === null ? (
        <div style={{ ...TYPE.caption, color: T.dim }}>Loading…</div>
      ) : lessons.length === 0 ? (
        <div data-empty="lessons" style={{ background: T.surfaceRaised, borderRadius: R.lg, border: `1px dashed ${T.borderStrong}` }}>
          <EmptyState T={T} icon={Lightbulb} tone="#D8B04A" compact
            title="No lessons logged yet"
            message="What went well, what went wrong and what the next project should do differently. Lessons are shared across the portfolio so future projects can learn from this one."
            action={canWrite ? (
              <GoldButton T={T} size="sm" icon={Plus} onClick={() => setModal({})}>Add Lesson</GoldButton>) : null} />
        </div>
      ) : (
        // Phase timeline (Wave 2): Planning → Execution → Closeout, a dot per phase on a gold line.
        <div data-lessons-timeline="" style={{ position: "relative", paddingLeft: 22 }}>
          <span aria-hidden="true" style={{ position: "absolute", left: 6, top: 6, bottom: 6, width: 2, borderRadius: 2,
            background: `linear-gradient(180deg, ${BRAND.gold}AA, ${BRAND.gold}22)` }} />
          {[...Object.keys(PHASE_META), "other"].map(ph => {
            const group = lessons.filter(l => ph === "other" ? !PHASE_META[l.phase] : l.phase === ph);
            if (!group.length) return null;
            return (
              <div key={ph} style={{ position: "relative", marginBottom: SP.sm }}>
                <span aria-hidden="true" style={{ position: "absolute", left: -21, top: 3, width: 12, height: 12, borderRadius: "50%",
                  background: T.surface, border: `2px solid ${BRAND.gold}` }} />
                <div style={{ ...TYPE.label, fontSize: 9.5, color: goldText(T), marginBottom: 8 }}>
                  {PHASE_META[ph]?.label || "Other"} <span style={{ color: T.dim }}>· {group.length}</span>
                </div>
                {group.map((l, i) => (
                  <LessonCard key={l.id} T={T} lesson={l} index={i} showProject={false} onOpen={setDetail} hidePhase />
                ))}
              </div>
            );
          })}
        </div>
      )}

      {detail && (
        <LessonDetailModal T={T} lesson={detail} canWrite={canWrite}
          onClose={() => setDetail(null)}
          onEdit={(l) => { setDetail(null); setModal(l); }}
          onDelete={(l) => setConfirmDel(l)} />
      )}
      {modal !== null && (
        <LessonFormModal T={T} session={session} supa={supa} lesson={modal.id ? modal : null}
          projectId={projectId} projects={[]} onClose={() => setModal(null)} onSaved={() => { setModal(null); reload(); }} />
      )}
      {confirmDel && (
        <ConfirmDeleteLesson T={T} lesson={confirmDel} onCancel={() => setConfirmDel(null)} onConfirm={() => del(confirmDel)} />
      )}
    </div>
  );
}
