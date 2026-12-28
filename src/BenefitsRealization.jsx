import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Sector, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LabelList,
} from "recharts";
import {
  Sparkles, TrendingUp, GraduationCap, Wallet, Coins, Percent, Pencil, Plus, Hourglass, ChevronDown, ChevronRight,
  Building2, PieChart as PieIcon, BarChart3, CalendarRange, RotateCcw, Trash2, FileText, HeartPulse, Activity, BookOpen, Banknote,
} from "lucide-react";
import { TYPE, SP, R, MOTION, BRAND, DATA, DK } from "./theme.js";
import { Button, Input, Select, Modal, Section, SectionTitle, EmptyState, useViewport } from "./ui.jsx";
import { ChartCard, yAxisWidth } from "./ds.jsx";
import { canEditPmo } from "./headView.js";
import { PAST_LABEL } from "./allProjects/flags.js";

/* ═══════════════════════════════════════════════════════════════════════════
   BENEFITS REALIZATION (PMO, 5 Nov 2026; asked for by the Chancellor and senior management)

   The PMO's own list of FY 25-26 and FY 26-27 projects, each tagged Revenue or Student Experience
   (table benefit_realization, read through the view benefit_realization_list, which adds `status`).
   Only the list: nothing is added automatically. An entry is shown once its project is finished:
     FY 26-27: stage Closed;   FY 25-26: not open on Past Projects.
   The database decides that (benefit_status); guests only ever receive shown entries (RLS).
   The PMO edits everything (budget, revenue with an as-of date for Revenue entries, description,
   name, ID, campus, FY, category), adds entries, removes (soft) and restores them, and sees the
   "Waiting to close" panel with the reason for each entry not shown yet.
   24 Nov 2026 (PMO): third benefit, Patient Experience, for the hospital and healthcare projects
   (category patient_experience; budget and description like Student Experience, no revenue figure).
   ═══════════════════════════════════════════════════════════════════════════ */

const ROSE = "#F472B6";   // categorical rose (light-mode text #B31E63 via textOf)
const CAT = {
  revenue:            { label: "Revenue",            short: "Revenue",  color: BRAND.gold,  icon: Coins },
  student_experience: { label: "Student Experience", short: "Student exp.", color: DATA.violet, icon: GraduationCap },
  patient_experience: { label: "Patient Experience", short: "Patient exp.", color: ROSE, icon: HeartPulse },
};
const KEYS = Object.keys(CAT);

// Section banner shared by the three benefits (24 Nov 2026, PMO: "make student and revenue look good the same way").
// Deep tinted band, glowing animated badge, a drawn motif along the bottom and stat chips.
const MOTIF = {
  // Revenue: a rising growth line with a gold point where it peaks
  revenue: (c) => (<>
    <path className="br-draw" d="M0 70 L60 64 L110 68 L170 52 L230 56 L290 40 L350 44 L410 26 L470 30 L530 14 L600 8" fill="none" stroke={c} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
    <path d="M0 70 L60 64 L110 68 L170 52 L230 56 L290 40 L350 44 L410 26 L470 30 L530 14 L600 8 V80 H0 Z" fill={c} opacity="0.10" />
    {[[170, 52], [290, 40], [410, 26], [530, 14]].map(([x, y], i) => <circle key={x} className="br-twinkle" style={{ animationDelay: `${i * 0.5}s` }} cx={x} cy={y} r="3.2" fill={c} />)}
  </>),
  // Student Experience: a winding learning path with stars along the way
  student_experience: (c) => (<>
    <path className="br-draw" d="M0 52 C60 20 120 72 180 46 S300 22 360 48 S480 70 540 36 S590 26 600 28" fill="none" stroke={c} strokeWidth="2" strokeDasharray="1 0" strokeLinecap="round" />
    {[[90, 44], [250, 30], [420, 58], [560, 30]].map(([x, y], i) => (
      <path key={x} className="br-twinkle" style={{ animationDelay: `${i * 0.6}s`, transformOrigin: `${x}px ${y}px` }}
        d={`M${x} ${y - 7} L${x + 2} ${y - 2} L${x + 7} ${y} L${x + 2} ${y + 2} L${x} ${y + 7} L${x - 2} ${y + 2} L${x - 7} ${y} L${x - 2} ${y - 2} Z`} fill={c} />))}
  </>),
  // Patient Experience: a heartbeat line
  patient_experience: (c) => (
    <path className="br-pulse" d="M0 50 H170 L188 50 L200 18 L214 72 L228 30 L240 50 H380 L394 50 L404 26 L416 64 L428 50 H600"
      fill="none" stroke={c} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />),
};
const DEEP = { revenue: "#3A2A0C", student_experience: "#261A52", patient_experience: "#3B1230" };
const BADGE_ANIM = { revenue: "br-float", student_experience: "br-float", patient_experience: "br-beat" };

function BenefitBanner({ T, cat, title, sub, stats, onAdd, compact }) {
  const c = CAT[cat].color, Icon = CAT[cat].icon;
  // Light mode: a light band tinted with the benefit's colour instead of a dark navy block inside a
  // white section (Wave 1, light-mode tokens). Dark mode keeps the deep band.
  const lt = T.mode === "light";
  const ink = lt ? T.textOf(c) : c;
  return (
    <div data-br-banner={cat} style={{ position: "relative", overflow: "hidden", borderRadius: R.lg, margin: compact ? `-${SP.xs}px 0 ${SP.md}px` : `0 0 ${SP.md}px`,
      padding: compact ? `${SP.md}px ${SP.md}px ${SP.md + 18}px` : `${SP.md}px ${SP.lg}px ${SP.md + 18}px`, color: lt ? T.text : "#fff",
      ...(lt ? { border: `1px solid ${c}40`, boxShadow: `inset 0 2px 0 ${c}` } : null),
      background: lt
        ? `radial-gradient(520px 200px at 100% 0%, ${c}2E, transparent 65%), linear-gradient(120deg, ${c}1F, ${T.surface} 78%)`
        : `radial-gradient(520px 200px at 100% 0%, ${c}55, transparent 65%), linear-gradient(120deg, ${DEEP[cat]}, ${BRAND.navyDeep} 70%)` }}>
      <svg aria-hidden="true" viewBox="0 0 600 80" preserveAspectRatio="none" style={{ position: "absolute", left: 0, right: 0, bottom: 2, width: "100%", height: 24, opacity: 0.8, overflow: "visible" }}>
        {MOTIF[cat](c)}
      </svg>
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: SP.md, flexWrap: "wrap" }}>
        <span className={BADGE_ANIM[cat]} style={{ width: 46, height: 46, borderRadius: 14, display: "grid", placeItems: "center", background: lt ? `${c}26` : `${c}33`, boxShadow: `0 0 0 1px ${c}66, 0 0 24px ${c}${lt ? "33" : "55"}` }}>
          <Icon size={24} color={ink} />
        </span>
        <div style={{ flex: 1, minWidth: 180 }}>
          <div style={{ ...TYPE.h2, fontSize: compact ? 17 : 20, color: lt ? T.text : "#fff" }}>{title}</div>
          <div style={{ ...TYPE.caption, color: lt ? T.textSoft : "rgba(255,255,255,0.75)", marginTop: 2 }}>{sub}</div>
        </div>
        <div style={{ display: "flex", gap: SP.sm, flexWrap: "wrap" }}>
          {stats.map(([v, l]) => (
            <div key={l} style={{ padding: "6px 12px", borderRadius: R.md, minWidth: 0,
              background: lt ? T.surface : "rgba(255,255,255,0.08)", border: lt ? `1px solid ${c}40` : "1px solid rgba(255,255,255,0.16)" }}>
              <div style={{ ...TYPE.h3, fontSize: 16, color: lt ? T.text : "#fff", fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }}>{v}</div>
              <div style={{ ...TYPE.label, fontSize: 8.5, color: lt ? T.muted : "rgba(255,255,255,0.65)" }}>{l}</div>
            </div>
          ))}
          {onAdd && <Button T={lt ? T : DK} size="sm" icon={Plus} onClick={onAdd}>Add</Button>}
        </div>
      </div>
    </div>
  );
}
const FYS = ["FY 25-26", "FY 26-27"];
const STAGE = { pdd_not_submitted: "PDD not submitted", identified: "PDD submitted", mt_review: "MT Review", ed_review: "ED Review",
  df_review: "DF Review", approved: "Approved", closed: "Closed" };
const reason = (s) => s === "open_past" ? `Not closed yet on ${PAST_LABEL}`
  : s === "not_in_portal" ? "Not found among FY 26-27 projects"
  : String(s || "").startsWith("stage:") ? `FY 26-27 stage: ${STAGE[s.slice(6)] || s.slice(6)} (shown once Closed)` : "Waiting";

const num = (v) => (v === null || v === undefined || v === "" ? null : Number(v));
const fmt = (n) => Number(n || 0).toLocaleString("en", { maximumFractionDigits: 0 });
const fmtM = (n) => { const v = Number(n || 0); return v >= 1e6 ? `${(v / 1e6).toFixed(v >= 1e8 ? 0 : 1)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}K` : fmt(v); };
const pkrM = (n) => `PKR ${fmtM(n)}`;
const fmtDay = (s) => s ? new Date(String(s).slice(0, 10) + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
const axis = (T) => ({ fontSize: 10.5, fontFamily: TYPE.body.fontFamily, fill: T.dim });
// Shorten a long name but keep its last bracket, so "(PRH)", "(RIH)" and "(MHH)" stay apart.
const short = (s, n) => {
  if (!s || s.length <= n) return s || "—";
  const tail = (/\s*\([^()]*\)\s*$/.exec(s) || [""])[0].trim();
  return tail && tail.length < n - 8 ? s.slice(0, n - tail.length - 2).trimEnd() + "… " + tail : s.slice(0, n - 1) + "…";
};
const reduced = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Count up once when a figure first appears or changes.
function useCount(target, ms = 1100) {
  const [v, setV] = useState(reduced() ? target : 0);
  const from = useRef(0);
  useEffect(() => {
    if (reduced()) { setV(target); return; }
    const a = from.current, t0 = performance.now(); let raf;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      setV(a + (target - a) * e);
      if (k < 1) raf = requestAnimationFrame(step); else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

// The animated figure re-renders on its own, never the whole page (a page re-render every frame restarted the charts' animation).
function CountUp({ value, format, ms }) { return format(useCount(value, ms)); }

function Tip({ T, active, payload, label, fmtV = pkrM, foot }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: T.mode === "dark" ? "rgba(20,36,60,0.97)" : "rgba(255,255,255,0.98)", border: `1px solid ${T.borderStrong}`,
      borderRadius: R.md, padding: `${SP.sm}px ${SP.md}px`, boxShadow: T.shadowLg, minWidth: 170, maxWidth: 300 }}>
      <div style={{ ...TYPE.label, color: T.muted, marginBottom: 6, overflowWrap: "anywhere" }}>{label}</div>
      {payload.filter(p => p.value !== null && p.value !== undefined).map((p, i) => (
        <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: SP.lg, marginTop: i ? 4 : 0 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6, ...TYPE.caption, color: T.textSoft }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: p.payload?.fill && !String(p.payload.fill).startsWith("url") ? p.payload.fill : p.color }} />{p.name}
          </span>
          <span style={{ ...TYPE.caption, color: T.text, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{fmtV(p.value)}</span>
        </div>
      ))}
      {foot && <div style={{ marginTop: 7, paddingTop: 6, borderTop: `1px solid ${T.border}`, ...TYPE.caption, color: T.muted }}>{foot}</div>}
    </div>
  );
}

function Seg({ T, value, set, items }) {
  return (
    <div role="tablist" style={{ display: "inline-flex", padding: 3, gap: 2, borderRadius: R.pill, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.16)" }}>
      {items.map(([v, l, c]) => {
        const on = value === v;
        return (
          <button key={v || "all"} role="tab" aria-selected={on} onClick={() => set(v)} className="pmo-focusable pmo-btn"
            style={{ border: "none", cursor: "pointer", padding: "5px 12px", borderRadius: R.pill, ...TYPE.caption, fontWeight: 700,
              background: on ? (c ? `${c}40` : "rgba(255,255,255,0.18)") : "transparent", color: on ? "#fff" : "rgba(255,255,255,0.7)",
              boxShadow: on ? `inset 0 0 0 1px ${c ? `${c}aa` : "rgba(255,255,255,0.35)"}` : "none", transition: `all ${MOTION.fast}` }}>{l}</button>
        );
      })}
    </div>
  );
}
// meter = [{ v: 0..1, c: colour }] drawn as one thin bar under the figure (10 Nov 2026: the cards looked empty on wide screens).
function Kpi({ T, compact, icon: Icon, label, value, sub, color, i, meter }) {
  return (
    <div className="pmo-lift br-rise" style={{ animationDelay: `${i * 90}ms`, minWidth: 0, padding: compact ? "12px 14px" : "18px 20px", borderRadius: R.lg,
      display: "flex", flexDirection: "column", position: "relative", overflow: "hidden",
      background: `linear-gradient(160deg, ${color}26, rgba(255,255,255,0.05) 55%)`, border: "1px solid rgba(255,255,255,0.14)",
      boxShadow: `inset 3px 0 0 ${color}`, backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, ...TYPE.label, fontSize: 10, color: "rgba(255,255,255,0.78)" }}>
        <span style={{ width: 26, height: 26, borderRadius: 8, display: "grid", placeItems: "center", background: `${color}38` }}><Icon size={14} color={color} /></span>{label}
      </div>
      <div style={{ ...TYPE.display, fontSize: compact ? 22 : 34, color: "#fff", marginTop: compact ? 6 : 10, fontVariantNumeric: "tabular-nums", letterSpacing: -0.6, lineHeight: 1.05 }}>{value}</div>
      {sub && <div style={{ ...TYPE.caption, color: "rgba(255,255,255,0.7)", marginTop: 4 }}>{sub}</div>}
      {meter && (
        <div style={{ marginTop: "auto", paddingTop: compact ? 10 : 14 }}>
          <div style={{ display: "flex", height: 5, borderRadius: 99, overflow: "hidden", background: "rgba(255,255,255,0.12)" }}>
            {meter.map((m, j) => <div key={j} style={{ width: `${Math.max(0, Math.min(1, m.v)) * 100}%`, background: m.c, transition: "width 900ms cubic-bezier(.2,.7,.2,1)" }} />)}
          </div>
        </div>
      )}
    </div>
  );
}
function Pill({ T, c, children }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "1px 8px", borderRadius: R.pill, whiteSpace: "nowrap",
      background: `${c}1f`, border: `1px solid ${c}55`, color: T.textOf(c), ...TYPE.caption, fontSize: 10.5, fontWeight: 700 }}>{children}</span>
  );
}
function L({ T, label, children, hint, wide }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 4, gridColumn: wide ? "1 / -1" : "auto", minWidth: 0 }}>
      <span style={{ ...TYPE.label, fontSize: 9.5, color: T.dim }}>{label}</span>
      {children}
      {hint && <span style={{ ...TYPE.caption, color: T.dim }}>{hint}</span>}
    </label>
  );
}

export function BenefitsRealizationPage({ T, session, supa }) {
  const vp = useViewport();
  const compact = vp.isCompact;
  const isPMO = canEditPmo(session);   // add / edit (not the Head PMO)
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState(null);
  const [fy, setFy] = useState("");          // "" = both years
  const [cat, setCat] = useState("");        // "" = both categories
  const [edit, setEdit] = useState(null);    // row being edited, or {} for a new entry
  const [read, setRead] = useState(null);    // card opened to read its description (PMO, 10 Nov 2026: shown on click, not on the card)
  const [showWaiting, setShowWaiting] = useState(false);
  const [showRemoved, setShowRemoved] = useState(false);
  const [anim, setAnim] = useState(() => !reduced());
  // Wave 2: the draw-in is switched off only after the charts (mounted once the rows load) have finished it; switching it
  // off mid-animation left recharts' value labels (bar totals, budget/revenue figures) hidden for good.
  const loaded = rows !== null;
  useEffect(() => { if (!loaded) return undefined; const t = setTimeout(() => setAnim(false), 2700); return () => clearTimeout(t); }, [loaded]);
  const A = (begin, dur) => ({ isAnimationActive: anim, animationBegin: begin, animationDuration: dur, animationEasing: "ease-out" });

  const load = useCallback(async () => {
    setErr(null);
    try {
      const r = await supa(`/rest/v1/benefit_realization_list?select=*&order=fiscal_year.asc,sr.asc.nullslast,project_name.asc`, {}, session.access_token);
      setRows(Array.isArray(r) ? r : []);
    } catch (e) { setErr(e.message || "Could not load Benefits Realization."); setRows([]); }
  }, [supa, session]);
  useEffect(() => { load(); }, [load]);

  const all = rows || [];
  const shown = useMemo(() => all.filter(r => r.status === "eligible" && !r.removed), [all]);
  const waiting = useMemo(() => all.filter(r => r.status !== "eligible" && !r.removed), [all]);
  const removed = useMemo(() => all.filter(r => r.removed), [all]);
  const view = useMemo(() => shown.filter(r => (!fy || r.fiscal_year === fy) && (!cat || r.category === cat)), [shown, fy, cat]);
  const rev = view.filter(r => r.category === "revenue");
  const se = view.filter(r => r.category === "student_experience");
  const pe = view.filter(r => r.category === "patient_experience");

  const siteN = (list) => new Set(list.map(r => r.campus).filter(Boolean)).size;
  const budgetOf = (list) => list.some(r => num(r.budget) !== null) ? pkrM(list.reduce((t, r) => t + (num(r.budget) || 0), 0)) : "—";

  const k = useMemo(() => {
    const budget = view.reduce((s, r) => s + (num(r.budget) || 0), 0);
    const withBudget = view.filter(r => num(r.budget) !== null).length;
    const revenue = rev.reduce((s, r) => s + (num(r.revenue) || 0), 0);
    const withRev = rev.filter(r => num(r.revenue) !== null).length;
    const both = rev.filter(r => num(r.revenue) !== null && num(r.budget) > 0);
    const bB = both.reduce((s, r) => s + num(r.budget), 0), bR = both.reduce((s, r) => s + num(r.revenue), 0);
    return { budget, withBudget, revenue, withRev, roi: bB > 0 ? bR / bB : null, roiN: both.length };
  }, [view, rev]);


  // Charts
  const split = useMemo(() => Object.keys(CAT).map(c => {
    const list = view.filter(r => r.category === c);
    return { key: c, name: CAT[c].label, value: list.length, budget: list.reduce((s, r) => s + (num(r.budget) || 0), 0), color: CAT[c].color };
  }).filter(s => s.value > 0), [view]);
  const byFy = useMemo(() => FYS.map(y => {
    const list = shown.filter(r => r.fiscal_year === y && (!cat || r.category === cat));
    return { name: y, revenue: list.filter(r => r.category === "revenue").length, student_experience: list.filter(r => r.category === "student_experience").length,
      patient_experience: list.filter(r => r.category === "patient_experience").length, budget: list.reduce((s, r) => s + (num(r.budget) || 0), 0) };
  }), [shown, cat]);
  const byCampus = useMemo(() => {
    const m = new Map();
    view.forEach(r => { const c = r.campus || "—"; const x = m.get(c) || { name: c, revenue: 0, student_experience: 0, patient_experience: 0 }; x[r.category]++; m.set(c, x); });
    const tot = (x) => x.revenue + x.student_experience + x.patient_experience;
    return [...m.values()].sort((a, b) => tot(b) - tot(a));
  }, [view]);
  const money = useMemo(() => rev.filter(r => num(r.budget) !== null || num(r.revenue) !== null)
    .map(r => ({ name: short(r.project_name, compact ? 17 : 54), full: r.project_name, budget: num(r.budget), revenue: num(r.revenue),
      roi: num(r.revenue) !== null && num(r.budget) > 0 ? num(r.revenue) / num(r.budget) : null }))
    .sort((a, b) => (b.revenue || 0) - (a.revenue || 0) || (b.budget || 0) - (a.budget || 0)), [rev, compact]);
  const [hoverSlice, setHoverSlice] = useState(null);
  const campusW = Math.min(compact ? 126 : 150, Math.max(64, Math.ceil(Math.max(0, ...byCampus.map(c => String(c.name).length)) * 6.2) + 12));
  const CH = 270;   // one height for the three small charts, so their cards line up
  // Stack total for a bar label (recharts hands the row either flat or under payload).
  const totalOf = (e) => { const d = e?.payload || e || {}; return (d.revenue || 0) + (d.student_experience || 0) + (d.patient_experience || 0) || ""; };

  if (rows === null) return <div style={{ flex: 1, padding: SP.xl, color: T.muted, fontSize: 13 }}>Loading Benefits Realization…</div>;

  // ── pieces ─────────────────────────────────────────────────────────────────
  // Wave 2: the charts sit in the shared ChartCard (Fraunces title, one-line insight, legend in series order).
  const card = (tone, icon, title, sub, body, attr, legend, footer) => (
    <ChartCard T={T} color={tone} icon={icon} title={title} insight={sub} legend={legend} footer={footer} pad={compact ? SP.md : SP.lg} {...attr}>
      {body}
    </ChartCard>
  );
  const catLegend = KEYS.filter(c => !cat || cat === c).map(c => ({ label: CAT[c].label, color: CAT[c].color }));
  const moneyW = compact ? 110 : yAxisWidth(money.map(m => m.name), (v) => v, { font: `11.5px ${TYPE.body.fontFamily}`, min: 120, max: 330, pad: 14 });
  const blank = (txt) => <span style={{ color: T.dim, fontStyle: "italic", fontWeight: 400 }}>{txt}</span>;
  const editBtn = (r) => isPMO ? (
    <button onClick={(e) => { e.stopPropagation(); setEdit(r); }} title="Edit" aria-label={`Edit ${r.project_name}`} className="pmo-focusable pmo-btn"
      style={{ background: "none", border: `1px solid ${T.border}`, borderRadius: R.sm, padding: 5, cursor: "pointer", color: T.muted, display: "grid", placeItems: "center" }}>
      <Pencil size={13} />
    </button>
  ) : null;

  // A card opens its description in a window; the card itself stays short.
  const cardProps = (r) => ({ role: "button", tabIndex: 0, onClick: () => setRead(r), "aria-label": `${r.project_name}: open description`,
    onKeyDown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setRead(r); } } });
  const readLink = (r, c) => r.description ? (
    <div data-br-read style={{ display: "inline-flex", alignItems: "center", gap: 5, marginTop: SP.sm, ...TYPE.caption, fontWeight: 700, color: T.textOf(c), position: "relative" }}>
      <FileText size={12} /> Read description <ChevronRight size={12} />
    </div>
  ) : isPMO ? <div style={{ marginTop: SP.sm, ...TYPE.caption, color: T.dim, fontStyle: "italic", position: "relative" }}>No description yet</div> : null;

  const noData = (msg) => (
    <div style={{ height: 200, display: "grid", placeItems: "center", textAlign: "center", padding: SP.lg, ...TYPE.bodySm, color: T.muted,
      border: `1px dashed ${T.border}`, borderRadius: R.md }}>{msg}</div>
  );
  const hs = hoverSlice != null ? split[hoverSlice] : null;
  const yearWord = fy || "FY 25-26 and FY 26-27";

  return (
    <div className="pmo-scroll" style={{ flex: 1, minHeight: 0, overflow: "auto", background: T.pageFill }}>
    <div data-page="benefits" style={{ padding: compact ? SP.md : SP.xl, display: "flex", flexDirection: "column", gap: SP.md }}>
      <style>{`
        @keyframes brRise { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
        @keyframes brGlow { 0%,100% { opacity: .55 } 50% { opacity: 1 } }
        @keyframes brPulse { from { stroke-dashoffset: 900 } to { stroke-dashoffset: 0 } }
        @keyframes brBeat { 0%,100% { transform: scale(1) } 12% { transform: scale(1.12) } 24% { transform: scale(1) } 36% { transform: scale(1.07) } 48% { transform: scale(1) } }
        .br-pulse { stroke-dasharray: 900; animation: brPulse 3.2s linear infinite }
        .br-beat { animation: brBeat 2.4s ease-in-out infinite }
        @keyframes brDraw { 0% { stroke-dashoffset: 900 } 55%,100% { stroke-dashoffset: 0 } }
        @keyframes brFloat { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-3px) } }
        @keyframes brTwinkle { 0%,100% { opacity: .35; transform: scale(.8) } 50% { opacity: 1; transform: scale(1.15) } }
        .br-draw { stroke-dasharray: 900; animation: brDraw 5s ease-out infinite }
        .br-float { animation: brFloat 3.2s ease-in-out infinite }
        .br-twinkle { transform-box: fill-box; transform-origin: center; animation: brTwinkle 2.6s ease-in-out infinite }
        .br-rise { animation: brRise 620ms cubic-bezier(.2,.7,.2,1) both }
        .br-card { transition: transform ${MOTION.fast}, box-shadow ${MOTION.fast}, border-color ${MOTION.fast} }
        .br-card:hover { transform: translateY(-2px); box-shadow: ${T.shadowLg}; }
        @media (prefers-reduced-motion: reduce) { .br-rise, .br-glow, .br-pulse, .br-beat, .br-draw, .br-float, .br-twinkle { animation: none !important } .br-pulse, .br-draw { stroke-dasharray: none } .br-card:hover { transform: none } }
      `}</style>

      {/* Hero */}
      <div data-br="hero" style={{ position: "relative", overflow: "hidden", borderRadius: R.xl, padding: compact ? SP.lg : `${SP.xl}px ${SP.xl}px`,
        background: `radial-gradient(900px 320px at 100% 0%, ${BRAND.gold}38, transparent 60%), radial-gradient(700px 300px at 0% 100%, ${DATA.violet}40, transparent 60%), linear-gradient(135deg, ${BRAND.navyDeep}, ${BRAND.navy})`,
        boxShadow: T.shadowLg, color: "#fff" }}>
        <svg aria-hidden="true" width="420" height="420" viewBox="0 0 420 420" style={{ position: "absolute", right: -120, top: -150, opacity: 0.35 }}>
          {[200, 160, 120].map((r, i) => <circle key={r} className="br-glow" cx="210" cy="210" r={r} fill="none" stroke={BRAND.gold} strokeOpacity={0.5 - i * 0.12}
            strokeDasharray={i === 1 ? "4 8" : "none"} style={{ animation: `brGlow ${3 + i}s ease-in-out infinite` }} />)}
        </svg>
        <div style={{ position: "relative", display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: SP.md }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, ...TYPE.label, color: BRAND.gold, letterSpacing: 1.4 }}>
              <Sparkles size={13} /> Benefits realization · {yearWord}
            </div>
            <div style={{ ...TYPE.display, fontSize: compact ? 24 : 32, marginTop: 6, lineHeight: 1.15 }}>
              <span data-tour="benefits-count"><CountUp value={view.length} ms={900} format={(v) => Math.round(v)} /> completed project{view.length === 1 ? "" : "s"} expected to deliver benefits</span>
            </div>
            <div data-tour="benefits-sub" style={{ ...TYPE.bodySm, color: "rgba(255,255,255,0.75)", marginTop: 4 }}>
              {rev.length ? `Revenue reported for ${k.withRev} of ${rev.length} revenue project${rev.length === 1 ? "" : "s"}` : "No revenue projects"} · {se.length} aimed at the student experience · {pe.length} at the patient experience{isPMO && waiting.length ? ` · ${waiting.length} more on the list once they close` : ""}
            </div>
          </div>
          <div style={{ display: "flex", gap: SP.sm, flexWrap: "wrap" }}>
            <Seg T={T} value={fy} set={setFy} items={[["", "Both years"], ...FYS.map(y => [y, y])]} />
            <Seg T={T} value={cat} set={setCat} items={[["", "All"], ["revenue", "Revenue", BRAND.gold], ["student_experience", "Student Experience", DATA.violet], ["patient_experience", "Patient Experience", ROSE]]} />
          </div>
        </div>
        <div style={{ position: "relative", display: "grid", gridTemplateColumns: compact ? "1fr 1fr" : "repeat(4, minmax(0,1fr))", gap: compact ? SP.sm : SP.md, marginTop: SP.lg }}>
          <Kpi T={T} compact={compact} i={0} icon={Sparkles} color={BRAND.gold} label="Projects completed" value={<CountUp value={view.length} ms={900} format={(v) => Math.round(v)} />} sub={`${rev.length} revenue · ${se.length} student · ${pe.length} patient`}
            meter={view.length ? [{ v: rev.length / view.length, c: BRAND.gold }, { v: se.length / view.length, c: DATA.violet }, { v: pe.length / view.length, c: ROSE }] : null} />
          <Kpi T={T} compact={compact} i={1} icon={Wallet} color={BRAND.blueBright} label="Budget invested" value={k.withBudget ? <CountUp value={k.budget} format={pkrM} /> : "—"}
            sub={k.withBudget === view.length ? "all budgets entered" : `${k.withBudget} of ${view.length} budgets entered`}
            meter={view.length ? [{ v: k.withBudget / view.length, c: BRAND.blueBright }] : null} />
          <Kpi T={T} compact={compact} i={2} icon={Coins} color={DATA.positive} label="Revenue generated" value={k.withRev ? <CountUp value={k.revenue} format={pkrM} /> : "—"}
            sub={rev.length ? `${k.withRev} of ${rev.length} revenue projects reported` : "no revenue projects in view"}
            meter={rev.length ? [{ v: k.withRev / rev.length, c: DATA.positive }] : null} />
          <Kpi T={T} compact={compact} i={3} icon={Percent} color={DATA.cyan} label="Return on budget" value={k.roi !== null ? `${k.roi.toFixed(2)}×` : "—"}
            sub={k.roiN ? `revenue ÷ budget · ${k.roiN} project${k.roiN === 1 ? "" : "s"} with both · full bar = paid back` : "needs budget and revenue"}
            meter={k.roi !== null ? [{ v: k.roi, c: DATA.cyan }] : null} />
        </div>
      </div>

      {err && <div style={{ fontSize: 12.5, color: T.textOf(DATA.danger) }}>{err}</div>}

      {view.length === 0 ? (
        <Section T={T}><EmptyState T={T} icon={Sparkles} title="Nothing to show yet"
          message={shown.length ? "No completed project matches these choices." : "None of the listed projects has closed yet. They appear here as they close."} /></Section>
      ) : (<>
        {/* Charts (10 Nov 2026: the three small charts share one row at one height; Revenue against budget has its own full-width row,
            because with nine budgets entered it grew to ~440 px and stretched the donut's card into an empty box) */}
        <div style={{ display: "grid", gap: SP.md, gridTemplateColumns: compact ? "1fr" : "repeat(auto-fit, minmax(340px, 1fr))", alignItems: "stretch" }}>
          {card(BRAND.gold, PieIcon, "Benefit mix", "Completed projects by benefit · click a slice to filter",
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1.05fr)", gap: SP.md, alignItems: "center", minHeight: CH - 14 }}>
              <div style={{ position: "relative", height: Math.min(CH - 40, 210) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <defs>{split.map((s, i) => (
                      <linearGradient key={i} id={`brSl${i}`} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor={s.color} stopOpacity={1} /><stop offset="100%" stopColor={s.color} stopOpacity={0.6} />
                      </linearGradient>))}</defs>
                    <Pie data={split} dataKey="value" nameKey="name" innerRadius="64%" outerRadius="88%" paddingAngle={split.length > 1 ? 3 : 0}
                      cornerRadius={6} stroke="none" startAngle={90} endAngle={-270} {...A(150, 1300)} activeIndex={hoverSlice ?? undefined}
                      activeShape={(p) => <g><Sector {...p} outerRadius={p.outerRadius + 6} /><Sector {...p} innerRadius={p.outerRadius + 9} outerRadius={p.outerRadius + 12} opacity={0.45} /></g>}
                      onMouseEnter={(_, i) => setHoverSlice(i)} onMouseLeave={() => setHoverSlice(null)} onClick={(d) => setCat(c => c === d?.payload?.key ? "" : d?.payload?.key)}>
                      {split.map((s, i) => <Cell key={i} fill={`url(#brSl${i})`} style={{ cursor: "pointer", outline: "none", opacity: hoverSlice != null && hoverSlice !== i ? 0.35 : 1, transition: "opacity 220ms" }} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none", textAlign: "center" }}>
                  <div style={{ ...TYPE.metric, fontSize: 28, lineHeight: 1, color: hs ? T.textOf(hs.color) : T.text }}>{hs ? hs.value : view.length}</div>
                  <div style={{ ...TYPE.label, color: T.muted, marginTop: 4, maxWidth: 96, lineHeight: 1.25 }}>{hs ? hs.name : "projects"}</div>
                </div>
              </div>
              {/* Wave 1: a vertical legend beside the donut (the three tiles under it cut every label) */}
              <div data-br-mix-legend style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
                {split.map((s, i) => (
                  <button key={s.key} type="button" data-cat={s.key} onClick={() => setCat(c => c === s.key ? "" : s.key)} onMouseEnter={() => setHoverSlice(i)} onMouseLeave={() => setHoverSlice(null)}
                    className="pmo-focusable" style={{ textAlign: "left", cursor: "pointer", minWidth: 0, padding: "7px 10px", borderRadius: R.md,
                      background: `${s.color}14`, border: `1px solid ${cat === s.key ? s.color : `${s.color}40`}`, color: T.text, fontFamily: "inherit" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, ...TYPE.caption, fontWeight: 700, color: T.textOf(s.color), lineHeight: 1.25 }}>
                      <span style={{ width: 8, height: 8, borderRadius: 99, background: s.color, flexShrink: 0 }} />{s.name}
                    </div>
                    <div style={{ ...TYPE.caption, color: T.muted, marginTop: 2, fontVariantNumeric: "tabular-nums" }}>
                      <b style={{ color: T.text }}>{s.value}</b> · {Math.round(100 * s.value / (view.length || 1))}%{s.budget ? ` · ${pkrM(s.budget)}` : ""}
                    </div>
                  </button>
                ))}
              </div>
            </div>, { "data-chart": "mix" })}

          {card(DATA.violet, Building2, "Where the benefits are", "Completed projects by campus / site and benefit",
            <div style={{ height: Math.max(CH, byCampus.length * 30 + 40) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byCampus} layout="vertical" margin={{ top: 4, right: 28, left: 0, bottom: 0 }} barCategoryGap={7} maxBarSize={20}>
                  <CartesianGrid stroke={T.border} horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={axis(T)} tickLine={false} axisLine={{ stroke: T.border }} />
                  <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={campusW}
                    tick={({ x, y, payload }) => (   // one line, fitted to the longest name (wave 1: "iverside Hospital"), full name on hover
                      <text x={x} y={y} dy={4} textAnchor="end" style={{ ...axis(T), fontSize: 11, fill: T.textSoft }}><title>{payload.value}</title>{short(String(payload.value), Math.floor((campusW - 10) / 6.2))}</text>
                    )} />
                  <Tooltip cursor={{ fill: T.rowHover }} content={(p) => <Tip {...p} T={T} fmtV={(v) => `${v} project${v === 1 ? "" : "s"}`} />} />
                  {KEYS.filter(c => !cat || cat === c).map((c, j, arr) => (
                    <Bar key={c} dataKey={c} name={CAT[c].label} stackId="c" fill={CAT[c].color} radius={j === arr.length - 1 ? [0, 5, 5, 0] : 0} {...A(200 + j * 350, 900)}
                      label={(p) => { const d = byCampus[p.index] || {}; const lastKey = [...arr].reverse().find(x => d[x]); if (c !== lastKey) return null; const v = totalOf(d); return v ? (
                        <text x={p.x + p.width + 6} y={p.y + p.height / 2 + 4} style={{ ...axis(T), fontWeight: 700, fill: T.textSoft }}>{v}</text>) : null; }} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>, { "data-chart": "campus" }, catLegend)}

          {card(DATA.cyan, CalendarRange, "FY 25-26 and FY 26-27", "Completed projects per year · FY 26-27 grows as projects close",
            <div style={{ height: CH }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byFy} margin={{ top: 20, right: 8, left: -14, bottom: 0 }} barCategoryGap="30%" maxBarSize={110}>
                  <CartesianGrid stroke={T.border} vertical={false} />
                  <XAxis dataKey="name" tick={{ ...axis(T), fontSize: 11.5, fill: T.textSoft }} tickLine={false} axisLine={{ stroke: T.border }} />
                  <YAxis allowDecimals={false} tick={axis(T)} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: T.rowHover }} content={(p) => {
                    const d = p.payload?.[0]?.payload;
                    return <Tip {...p} T={T} fmtV={(v) => `${v} project${v === 1 ? "" : "s"}`} foot={d ? (d.budget ? `Budget ${pkrM(d.budget)}` : "Budgets not entered") : null} />;
                  }} />
                  {KEYS.filter(c => !cat || cat === c).map((c, j, arr) => (
                    <Bar key={c} dataKey={c} name={CAT[c].label} stackId="f" fill={CAT[c].color} radius={j === arr.length - 1 ? [6, 6, 0, 0] : 0} {...A(200 + j * 350, 900)}
                      label={(p) => { const d = byFy[p.index] || {}; const lastKey = [...arr].reverse().find(x => d[x]); if (c !== lastKey) return null; const v = totalOf(d); return v ? (
                        <text x={p.x + p.width / 2} y={p.y - 6} textAnchor="middle" style={{ ...axis(T), fontSize: 12, fontWeight: 800, fill: T.text }}>{v}</text>) : null; }} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>, { "data-chart": "years" }, catLegend)}
        </div>

        {(!cat || cat === "revenue") && card(BRAND.blueBright, BarChart3, "Revenue against budget",
          `Each revenue project: budget invested and revenue generated${rev.length ? ` · revenue reported for ${k.withRev} of ${rev.length}` : ""}`,
          money.length ? (
            <div style={{ height: Math.max(200, money.length * 40 + 50) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={money} layout="vertical" margin={{ top: 4, right: 56, left: 0, bottom: 0 }} barCategoryGap={9} barGap={3} maxBarSize={14}>
                  <defs>
                    <linearGradient id="brBud" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor={BRAND.blueBright} stopOpacity={0.55} /><stop offset="100%" stopColor={BRAND.blueBright} /></linearGradient>
                    <linearGradient id="brRev" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor={DATA.positive} stopOpacity={0.55} /><stop offset="100%" stopColor={DATA.positive} /></linearGradient>
                  </defs>
                  <CartesianGrid stroke={T.border} horizontal={false} />
                  <XAxis type="number" tick={axis(T)} tickLine={false} axisLine={{ stroke: T.border }} tickFormatter={fmtM} />
                  <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={moneyW}
                    tick={({ x, y, payload }) => (   // one line, never wrapped; the full name is in the tooltip
                      <text x={x} y={y} dy={4} textAnchor="end" style={{ ...axis(T), fontSize: compact ? 10.5 : 11.5, fill: T.textSoft }}>{payload.value}</text>
                    )} />
                  <Tooltip cursor={{ fill: T.rowHover }} content={(p) => {
                    const d = p.payload?.[0]?.payload;
                    return <Tip {...p} T={T} label={d?.full || p.label} foot={d ? (d.roi !== null ? `Return ${d.roi.toFixed(2)}× the budget` : "Revenue not reported yet") : null} />;
                  }} />
                  <Bar dataKey="budget" name="Budget" fill="url(#brBud)" radius={[0, 5, 5, 0]} {...A(200, 900)}>
                    <LabelList dataKey="budget" position="right" formatter={(v) => v == null ? "" : fmtM(v)} style={{ ...axis(T), fontWeight: 700, fill: T.textOf(BRAND.blueBright) }} />
                  </Bar>
                  <Bar dataKey="revenue" name="Revenue" fill="url(#brRev)" radius={[0, 5, 5, 0]} {...A(600, 900)}>
                    <LabelList dataKey="revenue" position="right" formatter={(v) => v == null ? "" : fmtM(v)} style={{ ...axis(T), fontWeight: 700, fill: T.textOf(DATA.positive) }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : noData(rev.length ? (isPMO ? "Add the budget and revenue of the revenue projects (pencil on each card below) and this chart fills in." : "Budget and revenue figures are being added by the PMO.")
                                : "No revenue project in this view."), { "data-chart": "money" },
          money.length ? [{ label: "Budget", color: BRAND.blueBright }, { label: "Revenue", color: DATA.positive }] : null,
          // Wave 2: while few projects report, name the ones still awaiting revenue under the chart.
          (() => { const wait = rev.filter(r => num(r.revenue) === null); return money.length && wait.length
            ? `Awaiting revenue: ${wait.slice(0, 6).map(r => r.project_name).join(" · ")}${wait.length > 6 ? ` · and ${wait.length - 6} more` : ""}` : null; })())}

        {/* Revenue projects */}
        {rev.length > 0 && (
          <Section T={T} tone={BRAND.gold} pad={compact ? SP.md : SP.lg} data-br="revenue">
            <BenefitBanner T={T} cat="revenue" compact={compact}
              title={`Revenue · ${rev.length} project${rev.length === 1 ? "" : "s"}`}
              sub="Projects that bring income: budget invested, revenue generated so far and the return"
              stats={[[rev.length, "projects"], [budgetOf(rev), "budget invested"],
                [rev.some(r => num(r.revenue) !== null) ? pkrM(rev.reduce((t, r) => t + (num(r.revenue) || 0), 0)) : "—", "revenue generated"]]}
              onAdd={isPMO ? () => setEdit({ category: "revenue", fiscal_year: fy || "FY 25-26" }) : null} />
            <div style={{ display: "grid", gap: SP.sm, gridTemplateColumns: compact ? "1fr" : "repeat(auto-fill, minmax(340px, 1fr))" }}>
              {rev.map((r, i) => {
                const b = num(r.budget), v = num(r.revenue), roi = v !== null && b > 0 ? v / b : null;
                return (
                  <div key={r.id} data-br-card={r.project_code} className="br-card br-rise pmo-focusable" {...cardProps(r)} style={{ animationDelay: `${Math.min(i, 10) * 50}ms`, position: "relative", overflow: "hidden", cursor: "pointer",
                    padding: SP.md, borderRadius: R.lg, minWidth: 0, border: `1px solid ${BRAND.gold}45`, borderLeft: `3px solid ${BRAND.gold}`,
                    background: `linear-gradient(160deg, ${BRAND.gold}1a, ${T.surface} 58%)` }}>
                    <Coins aria-hidden="true" size={88} color={BRAND.gold} style={{ position: "absolute", right: -14, bottom: -20, opacity: 0.08 }} />
                    <div style={{ display: "flex", gap: SP.sm, alignItems: "flex-start", position: "relative" }}>
                      <span style={{ width: 30, height: 30, borderRadius: 9, flexShrink: 0, display: "grid", placeItems: "center", background: `${BRAND.gold}22`, border: `1px solid ${BRAND.gold}55` }}>
                        <Banknote size={15} color={T.textOf(BRAND.gold)} />
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ ...TYPE.h3, fontSize: 14, color: T.text, lineHeight: 1.3 }}>{r.project_name}</div>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 5, alignItems: "center" }}>
                          <span style={{ ...TYPE.caption, color: T.dim, fontFamily: "ui-monospace,Consolas,monospace" }}>{r.project_code}</span>
                          <Pill T={T} c={BRAND.blueBright}>{r.fiscal_year}</Pill>{r.campus && <Pill T={T} c={BRAND.gold}>{r.campus}</Pill>}
                        </div>
                      </div>
                      {editBtn(r)}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 0.8fr", gap: SP.sm, marginTop: SP.md, position: "relative" }}>
                      {[["Budget", b !== null ? pkrM(b) : blank("not entered"), BRAND.blueBright],
                        ["Revenue", v !== null ? pkrM(v) : blank("not reported"), DATA.positive],
                        ["Return", roi !== null ? `${roi.toFixed(2)}×` : blank("—"), DATA.cyan]].map(([l, val, c]) => (
                        <div key={l} style={{ padding: "8px 10px", borderRadius: R.md, background: `${c}12`, border: `1px solid ${c}33`, minWidth: 0 }}>
                          <div style={{ ...TYPE.label, fontSize: 9, color: T.dim }}>{l}</div>
                          <div style={{ ...TYPE.h3, fontSize: typeof val === "string" ? 14.5 : 12.5, lineHeight: 1.25, color: T.text, marginTop: 2, fontVariantNumeric: "tabular-nums", ...(typeof val === "string" ? { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } : {}) }}>{val}</div>
                        </div>
                      ))}
                    </div>
                    {roi !== null && (
                      <div title={`Revenue is ${Math.round(roi * 100)}% of the budget`} style={{ height: 6, borderRadius: 6, background: T.rowHover, marginTop: SP.sm, overflow: "hidden", position: "relative" }}>
                        <div style={{ height: "100%", width: `${Math.min(100, roi * 100)}%`, borderRadius: 6,
                          background: `linear-gradient(90deg, ${DATA.positive}88, ${DATA.positive})`, transition: "width 900ms ease-out" }} />
                      </div>
                    )}
                    {v !== null && r.revenue_as_of && <div style={{ ...TYPE.caption, color: T.dim, marginTop: 6 }}>Revenue as of {fmtDay(r.revenue_as_of)}</div>}
                    {readLink(r, BRAND.gold)}
                  </div>
                );
              })}
            </div>
          </Section>
        )}

        {/* Student Experience projects */}
        {se.length > 0 && (
          <Section T={T} tone={DATA.violet} pad={compact ? SP.md : SP.lg} data-br="student">
            <BenefitBanner T={T} cat="student_experience" compact={compact}
              title={`Student Experience · ${se.length} project${se.length === 1 ? "" : "s"}`}
              sub="Projects that improve campus life, learning spaces and the day-to-day of students"
              stats={[[se.length, "projects"], [siteN(se), "campuses / sites"], [budgetOf(se), "budget invested"]]}
              onAdd={isPMO ? () => setEdit({ category: "student_experience", fiscal_year: fy || "FY 25-26" }) : null} />
            <div style={{ display: "grid", gap: SP.sm, gridTemplateColumns: compact ? "1fr" : "repeat(auto-fill, minmax(300px, 1fr))" }}>
              {se.map((r, i) => {
                const b = num(r.budget);
                return (
                  <div key={r.id} data-br-card={r.project_code} className="br-card br-rise pmo-focusable" {...cardProps(r)} style={{ animationDelay: `${Math.min(i, 10) * 50}ms`, position: "relative", overflow: "hidden", cursor: "pointer",
                    padding: SP.md, borderRadius: R.lg, minWidth: 0, border: `1px solid ${DATA.violet}45`, borderLeft: `3px solid ${DATA.violet}`,
                    background: `linear-gradient(160deg, ${DATA.violet}1c, ${T.surface} 58%)` }}>
                    <GraduationCap aria-hidden="true" size={88} color={DATA.violet} style={{ position: "absolute", right: -14, bottom: -20, opacity: 0.09 }} />
                    <div style={{ display: "flex", gap: SP.sm, alignItems: "flex-start", position: "relative" }}>
                      <span style={{ width: 30, height: 30, borderRadius: 9, flexShrink: 0, display: "grid", placeItems: "center", background: `${DATA.violet}22`, border: `1px solid ${DATA.violet}55` }}>
                        <BookOpen size={15} color={T.textOf(DATA.violet)} />
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ ...TYPE.h3, fontSize: 14, color: T.text, lineHeight: 1.3 }}>{r.project_name}</div>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 5, alignItems: "center" }}>
                          <span style={{ ...TYPE.caption, color: T.dim, fontFamily: "ui-monospace,Consolas,monospace" }}>{r.project_code}</span>
                          <Pill T={T} c={BRAND.blueBright}>{r.fiscal_year}</Pill>{r.campus && <Pill T={T} c={DATA.violet}>{r.campus}</Pill>}
                        </div>
                      </div>
                      {editBtn(r)}
                    </div>
                    <div style={{ marginTop: SP.md, ...TYPE.caption, color: T.muted, position: "relative" }}>
                      Budget <b style={{ color: T.text, fontVariantNumeric: "tabular-nums" }}>{b !== null ? `PKR ${fmt(b)}` : blank("not entered")}</b>
                    </div>
                    {readLink(r, DATA.violet)}
                  </div>
                );
              })}
            </div>
          </Section>
        )}

        {/* Patient Experience projects (24 Nov 2026) */}
        {pe.length > 0 && (
          <Section T={T} tone={ROSE} pad={compact ? SP.md : SP.lg} data-br="patient">
            <BenefitBanner T={T} cat="patient_experience" compact={compact}
              title={`Patient Experience · ${pe.length} project${pe.length === 1 ? "" : "s"}`}
              sub="Hospital and healthcare projects that improve care, comfort and clinical services for patients"
              stats={[[pe.length, "projects"], [siteN(pe), "hospitals / sites"], [budgetOf(pe), "budget invested"]]}
              onAdd={isPMO ? () => setEdit({ category: "patient_experience", fiscal_year: fy || "FY 25-26" }) : null} />
            <div style={{ display: "grid", gap: SP.sm, gridTemplateColumns: compact ? "1fr" : "repeat(auto-fill, minmax(300px, 1fr))" }}>
              {pe.map((r, i) => {
                const b = num(r.budget);
                return (
                  <div key={r.id} data-br-card={r.project_code} className="br-card br-rise pmo-focusable" {...cardProps(r)} style={{ animationDelay: `${Math.min(i, 10) * 50}ms`, position: "relative", overflow: "hidden", cursor: "pointer",
                    padding: SP.md, borderRadius: R.lg, minWidth: 0, border: `1px solid ${ROSE}45`, borderLeft: `3px solid ${ROSE}`,
                    background: `linear-gradient(160deg, ${ROSE}1a, ${T.surface} 58%)` }}>
                    <HeartPulse aria-hidden="true" size={88} color={ROSE} style={{ position: "absolute", right: -14, bottom: -20, opacity: 0.09 }} />
                    <div style={{ display: "flex", gap: SP.sm, alignItems: "flex-start", position: "relative" }}>
                      <span style={{ width: 30, height: 30, borderRadius: 9, flexShrink: 0, display: "grid", placeItems: "center", background: `${ROSE}22`, border: `1px solid ${ROSE}55` }}>
                        <Activity size={15} color={T.textOf(ROSE)} />
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ ...TYPE.h3, fontSize: 14, color: T.text, lineHeight: 1.3 }}>{r.project_name}</div>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 5, alignItems: "center" }}>
                          <span style={{ ...TYPE.caption, color: T.dim, fontFamily: "ui-monospace,Consolas,monospace" }}>{r.project_code}</span>
                          <Pill T={T} c={BRAND.blueBright}>{r.fiscal_year}</Pill>{r.campus && <Pill T={T} c={ROSE}>{r.campus}</Pill>}
                        </div>
                      </div>
                      {editBtn(r)}
                    </div>
                    <div style={{ marginTop: SP.md, ...TYPE.caption, color: T.muted, position: "relative" }}>
                      Budget <b style={{ color: T.text, fontVariantNumeric: "tabular-nums" }}>{b !== null ? `PKR ${fmt(b)}` : blank("not entered")}</b>
                    </div>
                    {readLink(r, ROSE)}
                  </div>
                );
              })}
            </div>
          </Section>
        )}
      </>)}

      {/* PMO only: waiting and removed */}
      {isPMO && (
        <Section T={T} tone={DATA.warning} pad={compact ? SP.md : SP.lg} data-br="waiting">
          <button onClick={() => setShowWaiting(s => !s)} className="pmo-focusable pmo-btn"
            style={{ width: "100%", display: "flex", alignItems: "center", gap: SP.sm, background: "none", border: "none", cursor: "pointer", padding: 0, color: T.text, textAlign: "left" }}>
            {showWaiting ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            <Hourglass size={15} color={T.textOf(DATA.warning)} />
            <span style={{ ...TYPE.h3 }}>Waiting to close · {waiting.length}</span>
            <span style={{ ...TYPE.caption, color: T.muted }}>PMO only · listed projects that appear above once they are finished</span>
          </button>
          {showWaiting && (
            <div style={{ marginTop: SP.md, display: "flex", flexDirection: "column", gap: 6 }}>
              {waiting.length === 0 && <div style={{ ...TYPE.bodySm, color: T.muted }}>Every listed project is shown above.</div>}
              {waiting.map(r => (
                <div key={r.id} data-br-wait={r.project_code} style={{ display: "flex", alignItems: "center", gap: SP.sm, flexWrap: compact ? "wrap" : "nowrap",
                  padding: "8px 10px", borderRadius: R.md, background: T.surface, border: `1px solid ${T.border}` }}>
                  <Pill T={T} c={CAT[r.category].color}>{CAT[r.category].short}</Pill>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ ...TYPE.bodySm, color: T.text, fontWeight: 600 }}>{r.project_name}</div>
                    <div style={{ ...TYPE.caption, color: T.dim }}>{r.project_code} · {r.fiscal_year}{r.campus ? ` · ${r.campus}` : ""}</div>
                  </div>
                  <span style={{ ...TYPE.caption, color: T.textOf(DATA.warning), fontWeight: 700 }}>{reason(r.status)}</span>
                  {editBtn(r)}
                </div>
              ))}
              {removed.length > 0 && (
                <div style={{ marginTop: SP.sm }}>
                  <button onClick={() => setShowRemoved(s => !s)} className="pmo-focusable pmo-btn"
                    style={{ background: "none", border: "none", cursor: "pointer", color: T.muted, ...TYPE.caption, padding: 0 }}>
                    {showRemoved ? "Hide" : "Show"} removed entries ({removed.length})
                  </button>
                  {showRemoved && removed.map(r => (
                    <div key={r.id} style={{ display: "flex", alignItems: "center", gap: SP.sm, padding: "6px 10px", marginTop: 6, borderRadius: R.md, border: `1px dashed ${T.border}` }}>
                      <span style={{ flex: 1, ...TYPE.caption, color: T.muted, textDecoration: "line-through" }}>{r.project_name} · {r.fiscal_year} · {CAT[r.category].label}</span>
                      <Button T={T} size="sm" icon={RotateCcw} onClick={async () => {
                        try { await supa(`/rest/v1/benefit_realization?id=eq.${r.id}`, { method: "PATCH", body: JSON.stringify({ removed: false }) }, session.access_token); load(); }
                        catch { setErr("Could not restore the entry. Check the connection and try again."); }
                      }}>Restore</Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Section>
      )}

      {read && <ReadBenefit T={T} compact={compact} row={read} isPMO={isPMO} onClose={() => setRead(null)}
        onEdit={() => { setEdit(read); setRead(null); }} />}
      {edit && <EditBenefit T={T} compact={compact} row={edit} supa={supa} session={session}
        onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
    </div>
    </div>
  );
}

// ─── Read one entry (everyone who sees the page) ─────────────────────────────
function ReadBenefit({ T, compact, row: r, isPMO, onClose, onEdit }) {
  const isRev = r.category === "revenue";
  const meta = CAT[r.category] || CAT.student_experience;
  const c = meta.color;
  const b = num(r.budget), v = num(r.revenue), roi = v !== null && b > 0 ? v / b : null;
  const tiles = isRev
    ? [["Budget", b !== null ? `PKR ${fmt(b)}` : "Not entered"], ["Revenue", v !== null ? `PKR ${fmt(v)}` : "Not reported"], ["Return", roi !== null ? `${roi.toFixed(2)}×` : "—"]]
    : [["Budget", b !== null ? `PKR ${fmt(b)}` : "Not entered"]];
  return (
    <Modal T={T} isMobile={compact} onClose={onClose} icon={meta.icon} width={640}
      title={r.project_name} sub={[r.project_code, r.fiscal_year, r.campus, meta.label].filter(Boolean).join(" · ")}
      footer={<div style={{ display: "flex", gap: SP.sm, justifyContent: "flex-end", width: "100%" }}>
        {isPMO && <Button T={T} icon={Pencil} onClick={onEdit}>Edit</Button>}
        <Button T={T} variant="primary" onClick={onClose}>Close</Button>
      </div>}>
      <div data-br-reading>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${tiles.length}, minmax(0,1fr))`, gap: SP.sm }}>
          {tiles.map(([l, val]) => (
            <div key={l} style={{ padding: "8px 12px", borderRadius: R.md, background: `${c}12`, border: `1px solid ${c}33`, minWidth: 0 }}>
              <div style={{ ...TYPE.label, fontSize: 9, color: T.dim }}>{l}</div>
              <div style={{ ...TYPE.h3, fontSize: 15, color: T.text, marginTop: 2, fontVariantNumeric: "tabular-nums" }}>{val}</div>
            </div>
          ))}
        </div>
        {isRev && v !== null && r.revenue_as_of && <div style={{ ...TYPE.caption, color: T.dim, marginTop: 6 }}>Revenue as of {fmtDay(r.revenue_as_of)}</div>}
        <div style={{ ...TYPE.label, fontSize: 9.5, color: T.dim, marginTop: SP.lg }}>{isRev ? "How it generates revenue" : r.category === "patient_experience" ? "How patients benefit" : "How students benefit"}</div>
        <div style={{ ...TYPE.body, fontSize: 14, lineHeight: 1.6, color: r.description ? T.text : T.dim, fontStyle: r.description ? "normal" : "italic",
          whiteSpace: "pre-wrap", marginTop: 6 }}>{r.description || "No description yet."}</div>
      </div>
    </Modal>
  );
}

// ─── Edit / add (PMO) ─────────────────────────────────────────────────────────
function EditBenefit({ T, compact, row, supa, session, onClose, onSaved }) {
  const isNew = !row.id;
  const [f, setF] = useState(() => ({
    project_name: row.project_name || "", project_code: row.project_code || "", campus: row.campus || "",
    fiscal_year: row.fiscal_year || "FY 25-26", category: row.category || "revenue",
    budget: row.budget ?? "", revenue: row.revenue ?? "", revenue_as_of: row.revenue_as_of || "", description: row.description || "",
  }));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const set = (k, v) => setF(s => ({ ...s, [k]: v }));
  const money = (s) => { const t = String(s ?? "").replace(/[,\s]/g, ""); return t === "" ? null : Number(t); };
  const isRev = f.category === "revenue";

  const save = async () => {
    const budget = money(f.budget), revenue = isRev ? money(f.revenue) : null;
    if (!f.project_name.trim() || !f.project_code.trim()) return setMsg("Project name and ID are needed.");
    if ((budget !== null && !(budget >= 0)) || (revenue !== null && !(revenue >= 0))) return setMsg("Budget and revenue must be amounts in rupees (numbers only).");
    const body = {
      project_name: f.project_name.trim(), project_code: f.project_code.trim().toUpperCase(), campus: f.campus.trim() || null,
      fiscal_year: f.fiscal_year, category: f.category, budget, revenue,
      revenue_as_of: isRev && revenue !== null ? (f.revenue_as_of || null) : null, description: f.description.trim() || null,
    };
    setBusy(true); setMsg(null);
    try {
      const r = await supa(isNew ? `/rest/v1/benefit_realization?select=id` : `/rest/v1/benefit_realization?id=eq.${row.id}&select=id`,
        { method: isNew ? "POST" : "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(body) }, session.access_token);
      if (!Array.isArray(r) || !r[0]?.id) throw new Error("not saved");
      onSaved();
    } catch (e) {
      setBusy(false);
      setMsg(/duplicate|unique|23505/i.test(String(e?.message)) ? "This project is already on the list for that year and benefit."
        : "Could not save. Check the connection and try again.");
    }
  };
  const remove = async () => {
    setBusy(true);
    try { await supa(`/rest/v1/benefit_realization?id=eq.${row.id}`, { method: "PATCH", body: JSON.stringify({ removed: true }) }, session.access_token); onSaved(); }
    catch { setBusy(false); setMsg("Could not remove. Check the connection and try again."); }
  };

  const box = { width: "100%", boxSizing: "border-box", padding: "8px 10px", borderRadius: R.sm, border: `1px solid ${T.border}`, background: T.surface,
    color: T.text, fontSize: 13, fontFamily: TYPE.body.fontFamily, outline: "none" };

  return (
    <Modal T={T} isMobile={compact} onClose={busy ? undefined : onClose} icon={(CAT[f.category] || CAT.revenue).icon} width={600}
      title={isNew ? "Add a benefit entry" : "Edit benefit entry"} sub={isNew ? "Benefits Realization" : row.project_name}
      footer={
        <div style={{ display: "flex", gap: SP.sm, alignItems: "center", width: "100%", flexWrap: "wrap" }}>
          {!isNew && <Button T={T} variant="danger" size="sm" icon={Trash2} onClick={remove} disabled={busy}>Remove</Button>}
          <span style={{ flex: 1, ...TYPE.caption, color: T.textOf(DATA.danger) }}>{msg}</span>
          <Button T={T} onClick={onClose} disabled={busy}>Cancel</Button>
          <Button T={T} variant="primary" onClick={save} loading={busy}>{isNew ? "Add" : "Save"}</Button>
        </div>
      }>
      <div data-br-edit style={{ display: "grid", gridTemplateColumns: compact ? "1fr" : "1fr 1fr", gap: SP.md }}>
        <L T={T} label="Benefit">
          <select value={f.category} onChange={e => set("category", e.target.value)} style={box} aria-label="Benefit">
            <option value="revenue">Revenue</option><option value="student_experience">Student Experience</option><option value="patient_experience">Patient Experience</option>
          </select>
        </L>
        <L T={T} label="Fiscal year">
          <select value={f.fiscal_year} onChange={e => set("fiscal_year", e.target.value)} style={box} aria-label="Fiscal year">
            {FYS.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </L>
        <L T={T} label="Project name" wide><input value={f.project_name} onChange={e => set("project_name", e.target.value)} style={box} /></L>
        <L T={T} label="Project ID" hint={isNew ? `Shown once this project is finished (FY 26-27: Closed; FY 25-26: closed on ${PAST_LABEL}, or not listed there).` : null}>
          <input value={f.project_code} onChange={e => set("project_code", e.target.value)} style={{ ...box, fontFamily: "ui-monospace,Consolas,monospace" }} placeholder="IT.271107-01" />
        </L>
        <L T={T} label="Campus / site"><input value={f.campus} onChange={e => set("campus", e.target.value)} style={box} /></L>
        <L T={T} label="Project budget (PKR)" hint={money(f.budget) ? `PKR ${fmt(money(f.budget))}` : null}>
          <input inputMode="numeric" value={f.budget} onChange={e => set("budget", e.target.value)} style={box} placeholder="e.g. 7,086,831" />
        </L>
        {isRev ? <>
          <L T={T} label="Revenue generated (PKR)" hint={money(f.revenue) ? `PKR ${fmt(money(f.revenue))}` : null}>
            <input inputMode="numeric" value={f.revenue} onChange={e => set("revenue", e.target.value)} style={box} placeholder="e.g. 5,000,000" />
          </L>
          <L T={T} label="Revenue as of"><input type="date" value={f.revenue_as_of} onChange={e => set("revenue_as_of", e.target.value)} style={box} /></L>
        </> : <div />}
        <L T={T} label={isRev ? "How it generates revenue" : f.category === "patient_experience" ? "How patients benefit" : "How students benefit"} wide>
          <textarea value={f.description} onChange={e => set("description", e.target.value)} rows={5} style={{ ...box, resize: "vertical", lineHeight: 1.45 }}
            placeholder={isRev ? "e.g. New MS programme: 40 students enrolled in the first intake…" : f.category === "patient_experience" ? "e.g. New ward beds cut the waiting time for admission from 3 days to 1…" : "e.g. 600 students now use the upgraded lab every week…"} />
        </L>
      </div>
    </Modal>
  );
}
