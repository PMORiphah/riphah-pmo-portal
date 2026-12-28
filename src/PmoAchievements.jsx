import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { brandSerif } from "./brandSerif.js";
import {
  ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from "recharts";
import {
  Trophy, PiggyBank, Workflow, Medal, Cpu, Sparkles, Plus, Pencil, Trash2, Search, CalendarCheck, Coins, Users, Check,
  BarChart3, PieChart as PieIcon, Milestone, Star, FolderOpen, X,
} from "lucide-react";
import { TYPE, SP, R, MOTION, BRAND, DATA } from "./theme.js";
import { Button, Input, Modal, Section, SectionTitle, EmptyState, useViewport } from "./ui.jsx";
import { EnhanceAI } from "./EnhanceAI.jsx";
import { DateField } from "./ds.jsx";
import { nameInitials } from "./nameInitials.js";
import { ChartCard, LegendRow, barValueLabel } from "./ds.jsx";
import { todayRule } from "./dsCharts.jsx";

/* ═══════════════════════════════════════════════════════════════════════════
   PMO ACHIEVEMENTS (PMO, 12 Nov 2026): the first view of the Achievements/Goals
   tab. PMO only (nav + RLS on pmo_achievements). The PMO adds what the office
   achieved: title, Achieved on (a date the PMO picks), details, category,
   credit (whole team or one member), optional project and value in PKR.
   Click a card → "Achieved on <date>" with the full details. Added by/on is
   stamped by the server; Delete = removed (kept for the Activity Log).
   ═══════════════════════════════════════════════════════════════════════════ */

export const CATS = {
  delivery:    { label: "Delivery",    icon: Trophy,    color: BRAND.gold },
  savings:     { label: "Savings",     icon: PiggyBank, color: DATA.positive },
  process:     { label: "Process",     icon: Workflow,  color: BRAND.blueBright },
  recognition: { label: "Recognition", icon: Medal,     color: DATA.violet },
  digital:     { label: "Digital",     icon: Cpu,       color: DATA.cyan },
  other:       { label: "Other",       icon: Sparkles,  color: DATA.neutral },
};
const CREDITS = [
  { key: "team", fallback: "Whole PMO team" },
  { key: "head_pmo", fallback: "Mr. Yahya Khan" },
  { key: "manager_pmo", fallback: "Mr. Owais Javed" },
  { key: "exec_pmo", fallback: "Engr. Usman Ahmed Umar" },
  { key: "po1", fallback: "Mr. Abdullah Azhar" },
  { key: "po2", fallback: "Mr. Atisham ul Haq" },
];
// Several members may share an achievement (PMO, 15 Nov 2026): `credits` = member keys, empty = the whole team.
const MEMBER_KEYS = ["head_pmo", "manager_pmo", "exec_pmo", "po1", "po2"];
const CREDIT_COLOR = { team: BRAND.gold, head_pmo: "#EF7F4F", manager_pmo: BRAND.gold, exec_pmo: DATA.positive, po1: DATA.violet, po2: "#A8D13A" };
const creditsOf = (a) => (Array.isArray(a?.credits) && a.credits.length ? a.credits : (a?.credit && a.credit !== "team" ? [a.credit] : []));
const shortName = (n) => String(n || "").replace(/^(Mr|Mrs|Ms|Engr|Dr)\.?\s+/i, "");
const MONTHS = "Jul Aug Sep Oct Nov Dec Jan Feb Mar Apr May Jun".split(" ");

const reduced = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const num = (v) => (v === null || v === undefined || v === "" ? null : Number(v));
const fmt = (n) => Number(n || 0).toLocaleString("en", { maximumFractionDigits: 0 });
const fmtM = (n) => { const v = Number(n || 0); return v >= 1e6 ? `${(v / 1e6).toFixed(v >= 1e8 ? 0 : 1)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}K` : fmt(v); };
const fmtDay = (s) => s ? new Date(String(s).slice(0, 10) + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }).replace(/\bSept\b/, "Sep") : "";
const fmtLong = (s) => s ? new Date(String(s).slice(0, 10) + "T00:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "";
const fmtStamp = (s) => s ? new Date(s).toLocaleString("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).replace(/\bSept\b/, "Sep") : "";
// Fiscal year of a date: July to June ("FY 26-27").
const fyOf = (s) => { const d = new Date(String(s).slice(0, 10) + "T00:00:00"); const y = d.getFullYear() % 100, a = d.getMonth() >= 6 ? y : y - 1; return `FY ${String(a).padStart(2, "0")}-${String(a + 1).padStart(2, "0")}`; };
const todayPkt = () => new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10);
const axis = (T) => ({ fontSize: 10.5, fontFamily: TYPE.body.fontFamily, fill: T.dim });

function useCount(target, ms = 1000) {
  const [v, setV] = useState(reduced() ? target : 0);
  const from = useRef(0);
  useEffect(() => {
    if (reduced()) { setV(target); return; }
    const a = from.current, t0 = performance.now(); let raf;
    const step = (t) => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); setV(a + (target - a) * e); if (k < 1) raf = requestAnimationFrame(step); else from.current = target; };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}
function CountUp({ value, format = (v) => Math.round(v) }) { return format(useCount(value)); }

function Seg({ value, set, items }) {
  return (
    <div role="tablist" style={{ display: "inline-flex", flexWrap: "wrap", padding: 3, gap: 2, borderRadius: R.pill, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.16)" }}>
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

function Tip({ T, active, payload, label }) {
  if (!active || !payload?.length) return null;
  const rows = payload.filter(p => p.value);
  if (!rows.length) return null;
  return (
    <div style={{ background: T.mode === "dark" ? "rgba(20,36,60,0.97)" : "rgba(255,255,255,0.98)", border: `1px solid ${T.borderStrong}`,
      borderRadius: R.md, padding: `${SP.sm}px ${SP.md}px`, boxShadow: T.shadowLg, minWidth: 150 }}>
      {label && <div style={{ ...TYPE.label, color: T.muted, marginBottom: 6 }}>{label}</div>}
      {rows.map((p, i) => (
        <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: SP.lg, marginTop: i ? 4 : 0 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6, ...TYPE.caption, color: T.textSoft }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: p.payload?.color || p.color }} />{p.name}
          </span>
          <span style={{ ...TYPE.caption, color: T.text, fontWeight: 700 }}>{p.value}</span>
        </div>
      ))}
    </div>
  );
}

function Chip({ T, c, children, icon: Icon }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "1px 8px", borderRadius: R.pill, whiteSpace: "nowrap",
      background: `${c}1f`, border: `1px solid ${c}55`, color: T.textOf(c), ...TYPE.caption, fontSize: 10.5, fontWeight: 700 }}>
      {Icon && <Icon size={10} />}{children}</span>
  );
}

export function PmoAchievementsView({ T, session, supa, onOpenProject, onOpenPast }) {
  const vp = useViewport();
  const compact = vp.isCompact;
  const tok = session.access_token;
  const [rows, setRows] = useState(null);
  const [cfg, setCfg] = useState({});
  const [projects, setProjects] = useState([]);
  const [past, setPast] = useState([]);
  const [people, setPeople] = useState({});
  const [err, setErr] = useState(null);
  const [fy, setFy] = useState("");
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);       // achievement being read
  const [edit, setEdit] = useState(null);       // achievement being edited, or {} for new
  const [confirmDel, setConfirmDel] = useState(null);
  const [anim, setAnim] = useState(() => !reduced());
  // Draw once: the charts animate on first render, then stop. Timed from when the data has
  // arrived (it was timed from mount, so a slow load cut the animation short and Recharts
  // never showed the bar value labels, which wait for the animation to end; Wave 2).
  const loaded = rows !== null;
  useEffect(() => { if (!loaded) return; const t = setTimeout(() => setAnim(false), 2400); return () => clearTimeout(t); }, [loaded]);
  const A = (begin, dur) => ({ isAnimationActive: anim, animationBegin: begin, animationDuration: dur, animationEasing: "ease-out" });
  // Bars that carry value labels keep one animation setting: Recharts 3 never shows a bar's
  // labels once isAnimationActive is switched off mid-way, so these do not take part in the
  // draw-once switch (they still draw in once; they only glide again if their data changes).
  const AL = (begin, dur) => ({ isAnimationActive: !reduced(), animationBegin: begin, animationDuration: dur, animationEasing: "ease-out" });

  const load = useCallback(async () => {
    setErr(null);
    try {
      const [a, s, p, pp, u] = await Promise.all([
        supa("/rest/v1/pmo_achievements?removed=eq.false&select=*&order=achieved_on.desc,created_at.desc", {}, tok),
        supa("/rest/v1/settings?key=eq.team_config&select=value", {}, tok).catch(() => []),
        supa("/rest/v1/projects?select=id,code,name,campus&order=name.asc", {}, tok).catch(() => []),
        supa("/rest/v1/past_projects?select=id,code,name,fiscal_year&order=name.asc", {}, tok).catch(() => []),
        supa("/rest/v1/user_profiles?select=id,full_name,username", {}, tok).catch(() => []),
      ]);
      setRows(Array.isArray(a) ? a : []);
      setCfg((Array.isArray(s) && s[0]?.value) || {});
      setProjects(Array.isArray(p) ? p : []);
      setPast(Array.isArray(pp) ? pp : []);
      setPeople(Object.fromEntries((Array.isArray(u) ? u : []).map(x => [x.id, (x.full_name || x.username || "").trim()])));
    } catch (e) { setErr(e.message || "Could not load the achievements."); setRows([]); }
  }, [supa, tok]);
  useEffect(() => { load(); }, [load]);

  const creditName = useCallback((k) => k === "team" ? "Whole PMO team" : (cfg[k]?.name || CREDITS.find(c => c.key === k)?.fallback || k).trim(), [cfg]);
  // "Whole PMO team", "Owais Javed", "Owais Javed & Usman Ahmed Umar", "Owais Javed, Usman Ahmed Umar +1"
  const creditLabel = useCallback((a, full) => {
    const ks = creditsOf(a); if (!ks.length) return "Whole PMO team";
    const ns = ks.map(k => shortName(creditName(k)));
    if (full || ns.length === 1) return ns.join(", ");
    return ns.length === 2 ? `${ns[0]} & ${ns[1]}` : `${ns.slice(0, 2).join(", ")} +${ns.length - 2}`;
  }, [creditName]);
  const projById = useMemo(() => Object.fromEntries(projects.map(p => [p.id, p])), [projects]);
  const pastById = useMemo(() => Object.fromEntries(past.map(p => [p.id, p])), [past]);
  const projOf = (a) => a.project_id ? projById[a.project_id] : a.past_project_id ? pastById[a.past_project_id] : null;

  const all = rows || [];
  const today = todayPkt(), thisFy = fyOf(today);
  const fys = useMemo(() => [...new Set([thisFy, ...all.map(a => fyOf(a.achieved_on))])].sort().reverse(), [all, thisFy]);
  const view = all.filter(a => (!fy || fyOf(a.achieved_on) === fy) && (!cat || a.category === cat) && (() => {
    const s = q.trim().toLowerCase(); if (!s) return true;
    const p = projOf(a);
    return [a.title, a.details, p?.name, p?.code, creditLabel(a, true), CATS[a.category]?.label].some(x => String(x || "").toLowerCase().includes(s));
  })());

  const latest = view[0] || null;
  const k = useMemo(() => ({
    total: view.length,
    fy: all.filter(a => fyOf(a.achieved_on) === thisFy).length,
    month: all.filter(a => a.achieved_on.slice(0, 7) === today.slice(0, 7)).length,
    value: view.reduce((s, a) => s + (num(a.value_pkr) || 0), 0),
    valued: view.filter(a => num(a.value_pkr)).length,
  }), [view, all, thisFy, today]);

  // Per month of the chosen FY (or the current FY), stacked by category.
  const chartFy = fy || thisFy;
  const byMonth = useMemo(() => {
    const a0 = 2000 + Number(chartFy.slice(3, 5));
    return MONTHS.map((m, i) => {
      const y = i < 6 ? a0 : a0 + 1, mm = String(((i + 6) % 12) + 1).padStart(2, "0");
      const row = { name: m, key: `${y}-${mm}` };
      Object.keys(CATS).forEach(c => { row[c] = view.filter(a => a.achieved_on.slice(0, 7) === `${y}-${mm}` && a.category === c).length; });
      return row;
    });
  }, [view, chartFy]);
  const byCat = useMemo(() => Object.entries(CATS).map(([key, c]) => ({ key, name: c.label, value: view.filter(a => a.category === key).length, color: c.color })).filter(x => x.value), [view]);
  // An achievement counts for every member it credits; "Whole PMO team" counts the ones with no member named.
  const byCredit = useMemo(() => CREDITS.map(c => ({ name: shortName(creditName(c.key)),
    value: view.filter(a => c.key === "team" ? creditsOf(a).length === 0 : creditsOf(a).includes(c.key)).length,
    color: CREDIT_COLOR[c.key] || DATA.info })), [view, creditName]);
  // Timeline: dots across the chosen FY (Jul 1 to Jun 30).
  const tl = useMemo(() => {
    const a0 = 2000 + Number(chartFy.slice(3, 5));
    const start = new Date(`${a0}-07-01T00:00:00`), end = new Date(`${a0 + 1}-06-30T00:00:00`), span = end - start;
    const dots = view.filter(a => fyOf(a.achieved_on) === chartFy).map(a => ({ a, x: Math.max(0, Math.min(1, (new Date(a.achieved_on + "T00:00:00") - start) / span)) }))
      .sort((p, q2) => p.x - q2.x);
    const nowX = Math.max(0, Math.min(1, (new Date(today + "T00:00:00") - start) / span));
    return { dots, nowX, isCurrent: chartFy === thisFy };
  }, [view, chartFy, today, thisFy]);

  const remove = async (a) => {
    try {
      await supa(`/rest/v1/pmo_achievements?id=eq.${a.id}`, { method: "PATCH", body: JSON.stringify({ removed: true }) }, tok);
      setRows(rs => rs.filter(x => x.id !== a.id)); setOpen(null);
    } catch { setErr("Could not delete. Check the connection and try again."); }
  };

  if (rows === null) return <div style={{ flex: 1, padding: SP.xl, color: T.muted, fontSize: 13 }}>Loading achievements…</div>;
  // Wave 2: the shared ChartCard frame (Fraunces title + insight line).
  const card = (tone, icon, title, sub, body, attr, extra) => (
    <ChartCard T={T} color={tone} icon={icon} title={title} insight={sub} pad={compact ? SP.md : SP.lg} {...attr} style={{ minWidth: 0, ...extra }}>
      {body}
    </ChartCard>
  );
  const CH = 240;

  return (
    <div className="pmo-scroll" style={{ flex: 1, minHeight: 0, overflow: "auto", background: T.pageFill }}>
    <div data-page="pmo-achievements" style={{ padding: compact ? SP.md : SP.xl, paddingTop: compact ? SP.sm : SP.md, display: "flex", flexDirection: "column", gap: SP.md }}>
      <style>{`
        @keyframes paRise { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
        @keyframes paGlow { 0%,100% { opacity: .5 } 50% { opacity: 1 } }
        @keyframes paShine { 0% { transform: translateX(-120%) } 60%,100% { transform: translateX(220%) } }
        @keyframes paPulse { 0%,100% { transform: scale(1); opacity: .9 } 50% { transform: scale(1.35); opacity: .35 } }
        .pa-rise { animation: paRise 600ms cubic-bezier(.2,.7,.2,1) both }
        .pa-card { transition: transform ${MOTION.fast}, box-shadow ${MOTION.fast}, border-color ${MOTION.fast} }
        .pa-card:hover { transform: translateY(-3px); box-shadow: ${T.shadowLg}; }
        .pa-card:hover .pa-shine { animation: paShine 1.1s ease-out 1 }
        .pa-medal { transition: transform ${MOTION.fast}, box-shadow ${MOTION.fast} }
        @keyframes paLaurel { 0%,100% { opacity: .65; transform: scale(1) } 50% { opacity: 1; transform: scale(1.03) } }
        .pa-laurel { animation: paLaurel 6s ease-in-out infinite; transform-origin: 50% 55% }
        .pa-card:hover .pa-medallion { transform: rotate(-8deg) scale(1.04) } .pa-medallion { transition: transform ${MOTION.base} }
        @media (prefers-reduced-motion: reduce) { .pa-rise, .pa-glow, .pa-pulse, .pa-laurel { animation: none !important } .pa-card:hover .pa-medallion { transform: none } .pa-card:hover { transform: none } .pa-card:hover .pa-shine { animation: none } }
      `}</style>

      {/* Hero */}
      <div data-pa="hero" style={{ position: "relative", overflow: "hidden", borderRadius: R.xl, padding: compact ? SP.lg : SP.xl, color: "#fff", boxShadow: T.shadowLg,
        background: `radial-gradient(900px 340px at 100% 0%, ${BRAND.gold}55, transparent 60%), radial-gradient(760px 320px at 10% 110%, ${BRAND.gold}33, transparent 62%), radial-gradient(600px 260px at 55% 120%, ${DATA.violet}26, transparent 60%), linear-gradient(135deg, ${BRAND.navyDeep}, ${BRAND.navy} 62%, ${BRAND.goldDeep || BRAND.gold}55)` }}>
        <svg aria-hidden="true" width="440" height="440" viewBox="0 0 440 440" style={{ position: "absolute", right: -110, top: -150, opacity: 0.4 }}>
          {[210, 170, 130].map((r, i) => <circle key={r} className="pa-glow" cx="220" cy="220" r={r} fill="none" stroke={BRAND.gold} strokeOpacity={0.5 - i * 0.12}
            strokeDasharray={i === 1 ? "4 8" : "none"} style={{ animation: `paGlow ${3 + i}s ease-in-out infinite` }} />)}
        </svg>
        <div style={{ position: "relative", display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: SP.md }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, ...TYPE.label, color: BRAND.gold, letterSpacing: 1.4 }}><Trophy size={13} /> PMO Achievements · {fy || "all years"}</div>
            <div style={{ ...TYPE.display, fontFamily: brandSerif(), fontWeight: 600, fontSize: compact ? 24 : 32, marginTop: 6, lineHeight: 1.15 }}>
              <span data-tour="achieve-count"><CountUp value={k.total} /> achievement{k.total === 1 ? "" : "s"} by the PMO</span>
            </div>
            <div style={{ ...TYPE.bodySm, color: "rgba(255,255,255,0.75)", marginTop: 4 }}>
              {byCat.length ? byCat.map(c => `${c.value} ${c.name.toLowerCase()}`).join(" · ") : "Add what the office has achieved; the charts fill in as you go."}
            </div>
          </div>
          <div style={{ display: "flex", gap: SP.sm, flexWrap: "wrap", alignItems: "center" }}>
            <Button T={T} variant="gold" icon={Plus} onClick={() => setEdit({})} data-add-achievement>Add achievement</Button>
          </div>
        </div>
        {/* Wave 3: the trophy wall's centrepiece: value delivered as the hero figure inside a laurel,
            the other counts as one compact strip, and the latest achievement as a ticker. */}
        <div data-pa-kpis="" style={{ position: "relative", display: "grid", gridTemplateColumns: compact ? "1fr" : "minmax(0, 1.15fr) minmax(0, 1fr)", gap: compact ? SP.md : SP.lg,
          alignItems: "stretch", marginTop: SP.lg }}>
          <div data-pa-value="" className="pa-rise" style={{ position: "relative", overflow: "hidden", borderRadius: R.lg, padding: compact ? "14px 16px" : "18px 22px",
            display: "flex", alignItems: "center", gap: compact ? SP.md : SP.lg,
            background: `linear-gradient(135deg, ${BRAND.gold}33, rgba(255,255,255,0.04) 60%)`, border: `1px solid ${BRAND.gold}55`, boxShadow: `inset 0 1px 0 rgba(255,255,255,0.12)` }}>
            <span style={{ position: "relative", width: compact ? 74 : 96, height: compact ? 74 : 96, flexShrink: 0, display: "grid", placeItems: "center" }}>
              <span style={{ position: "absolute", inset: 0 }}><Laurel size={compact ? 74 : 96} /></span>
              <span style={{ position: "relative", width: compact ? 36 : 44, height: compact ? 36 : 44, borderRadius: 99, display: "grid", placeItems: "center",
                background: `radial-gradient(circle at 35% 30%, ${BRAND.gold}, ${BRAND.goldDeep || BRAND.gold})`, boxShadow: `0 6px 18px -6px ${BRAND.gold}` }}>
                <Coins size={compact ? 17 : 20} color="#0B2740" /></span>
            </span>
            <div style={{ minWidth: 0 }}>
              <div style={{ ...TYPE.label, fontSize: 10, color: BRAND.gold, letterSpacing: 1.3 }}>Value delivered</div>
              <div style={{ fontFamily: brandSerif(), fontWeight: 600, fontSize: compact ? 38 : 56, lineHeight: 1.02, color: "#fff", fontVariantNumeric: "tabular-nums",
                marginTop: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", textShadow: `0 2px 24px ${BRAND.gold}55` }}>
                {k.value ? <CountUp value={k.value} format={(v) => `PKR ${fmtM(v)}`} /> : "—"}
              </div>
              <div style={{ ...TYPE.caption, color: "rgba(255,255,255,0.74)", marginTop: 4 }}>
                {k.valued ? `from ${k.valued} achievement${k.valued === 1 ? "" : "s"} with a value` : "add a value to an achievement"}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: compact ? SP.sm : SP.md, minWidth: 0 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: compact ? 6 : SP.sm }}>
              {[[Trophy, BRAND.gold, compact ? "Total" : "Achievements", k.total, fy || cat || q ? "in this view" : "all years"],
                [Star, DATA.violet, compact ? "This FY" : "This fiscal year", k.fy, thisFy],
                [CalendarCheck, DATA.positive, compact ? "Month" : "This month", k.month, new Date(today + "T00:00:00").toLocaleDateString("en-GB", { month: compact ? "short" : "long", year: "numeric" }).replace(/\bSept\b/, "Sep")]]
                .map(([Icon, c, label, v, sub], i) => (
                <div key={label} className="pa-rise" style={{ animationDelay: `${(i + 1) * 90}ms`, minWidth: 0, padding: compact ? "9px 10px" : "12px 14px", borderRadius: R.md,
                  background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.13)", boxShadow: `inset 0 -2px 0 ${c}` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, ...TYPE.label, fontSize: 9.5, color: "rgba(255,255,255,0.74)", minWidth: 0 }}>
                    <Icon size={12} color={c} style={{ flexShrink: 0 }} /><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span></div>
                  <div style={{ fontSize: compact ? 20 : 26, fontWeight: 700, color: "#fff", marginTop: 4, fontVariantNumeric: "tabular-nums", lineHeight: 1.05 }}><CountUp value={v} /></div>
                  <div style={{ ...TYPE.caption, fontSize: 10.5, color: "rgba(255,255,255,0.66)", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{sub}</div>
                </div>
              ))}
            </div>
            {latest && (() => { const c = CATS[latest.category] || CATS.other, Icon = c.icon; return (
              <button type="button" data-pa-latest="" className="pmo-focusable pa-rise" onClick={() => setOpen(latest)}
                style={{ animationDelay: "380ms", flex: 1, display: "flex", alignItems: "center", gap: 10, minWidth: 0, textAlign: "left", cursor: "pointer",
                  padding: compact ? "9px 12px" : "10px 14px", borderRadius: R.md, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.12)", color: "#fff" }}>
                <span aria-hidden="true" style={{ width: 30, height: 30, borderRadius: 99, flexShrink: 0, display: "grid", placeItems: "center", background: c.color,
                  boxShadow: `0 0 0 3px ${c.color}33` }}><Icon size={14} color="#fff" /></span>
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span style={{ display: "block", ...TYPE.label, fontSize: 9.5, color: BRAND.gold }}>Latest · {fmtDay(latest.achieved_on)}</span>
                  <span style={{ display: "block", fontSize: 13.5, fontWeight: 600, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{latest.title}</span>
                </span>
              </button>
            ); })()}
          </div>
        </div>
        <div style={{ position: "relative", display: "flex", gap: SP.sm, flexWrap: "wrap", alignItems: "center", marginTop: SP.md }}>
          <Seg value={fy} set={setFy} items={[["", "All years"], ...fys.map(y => [y, y])]} />
          <Seg value={cat} set={setCat} items={[["", "All"], ...Object.entries(CATS).map(([key, c]) => [key, c.label, c.color])]} />
          <div style={{ flex: compact ? "1 1 100%" : "0 1 280px", marginLeft: compact ? 0 : "auto" }}>
            <Input T={T} icon={Search} value={q} onChange={e => setQ(e.target.value)} onClear={() => setQ("")} placeholder="Search achievements…" full />
          </div>
        </div>
      </div>

      {err && <div style={{ fontSize: 12.5, color: T.textOf(DATA.danger) }}>{err}</div>}

      {all.length === 0 ? (
        <Section T={T}><EmptyState T={T} icon={Trophy} title="No achievements yet"
          message="Add the first thing the PMO has achieved. Each one keeps its date and details, and the charts build up as you add more."
          action={<Button T={T} variant="gold" icon={Plus} onClick={() => setEdit({})}>Add achievement</Button>} /></Section>
      ) : (<>
        {/* Wave 3: the milestone ribbon (months as panels, medals stacked; phones two rows of six). */}
        {card(BRAND.gold, Milestone, `Milestones · ${chartFy}`, tl.dots.length ? `${tl.dots.length} achievement${tl.dots.length === 1 ? "" : "s"} across the year, by month` : "No achievements in this fiscal year yet",
          <MilestoneRibbon T={T} compact={compact} dots={tl.dots} today={today} isCurrent={tl.isCurrent} onOpen={setOpen} anim={anim} />, { "data-pa-timeline": "" })}

        {/* Charts (Wave 2): ChartCard frames with an insight from the data, a Today rule on
            the month chart (later months faded), donut with its legend beside it (no orphan
            legend row), credit bars with avatars and counts. */}
        {(() => {
          const monthIdx = tl.isCurrent ? MONTHS.indexOf(new Date(today + "T00:00:00").toLocaleDateString("en-GB", { month: "short" }).replace(/\bSept\b/, "Sep")) : -1;
          const busiestM = [...byMonth].map(m => ({ m, n: Object.keys(CATS).reduce((x, c) => x + (m[c] || 0), 0) })).sort((x, y) => y.n - x.n)[0];
          const topCat = [...byCat].sort((x, y) => y.value - x.value)[0];
          const credSorted = byCredit;
          const topCred = [...byCredit].sort((x, y) => y.value - x.value)[0];
          const CredTick = ({ x, y, payload }) => {
            const row = byCredit.find(r => r.name === payload.value) || {};
            const v = String(payload.value), n = compact ? 14 : 18;
            const ini = v === "Whole PMO team" ? "PMO" : nameInitials(v);
            return (
              <g transform={`translate(${x},${y})`}>
                <circle cx={-11} cy={0} r={9} fill={row.color || T.border} />
                <text x={-11} y={3} textAnchor="middle" style={{ fontSize: ini.length > 2 ? 6.5 : 8, fontWeight: 800, fill: "#fff", fontFamily: TYPE.body.fontFamily }}>{ini}</text>
                <text x={-26} y={4} textAnchor="end" style={{ ...axis(T), fontSize: 11, fill: T.textSoft }}>{v.length > n ? v.slice(0, n - 1) + "…" : v}</text>
              </g>
            );
          };
          return (
        <div style={{ display: "grid", gap: SP.md, gridTemplateColumns: compact ? "1fr" : "repeat(auto-fit, minmax(340px, 1fr))" }}>
          <ChartCard T={T} icon={BarChart3} color={BRAND.gold} data-chart="per-month"
            title={`Achievements per month · ${chartFy}`}
            insight={busiestM && busiestM.n ? `${busiestM.m.name} was the busiest month with ${busiestM.n} · stacked by category` : "Stacked by category"}
            legend={Object.entries(CATS).filter(([key]) => byCat.some(c => c.key === key)).map(([, c]) => ({ label: c.label, color: c.color }))}>
            <div style={{ height: CH }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byMonth} margin={{ top: 24, right: 8, left: -18, bottom: 0 }} barCategoryGap="22%">
                  <CartesianGrid stroke={T.border} vertical={false} />
                  <XAxis dataKey="name" tick={axis(T)} tickLine={false} axisLine={{ stroke: T.border }} interval={compact ? 1 : 0} />
                  <YAxis allowDecimals={false} tick={axis(T)} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: T.rowHover }} content={(p) => <Tip {...p} T={T} />} />
                  {Object.entries(CATS).map(([key, c], i, arr) => (
                    <Bar key={key} dataKey={key} name={c.label} stackId="m" fill={c.color} maxBarSize={22} radius={i === arr.length - 1 ? [5, 5, 0, 0] : 0} {...A(120 + i * 90, 900)}>
                      {byMonth.map((m, j) => <Cell key={j} fillOpacity={monthIdx >= 0 && j > monthIdx ? 0.55 : 1} />)}
                    </Bar>
                  ))}
                  {monthIdx >= 0 && todayRule(T, MONTHS[monthIdx])}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
          <ChartCard T={T} icon={PieIcon} color={DATA.violet} data-chart="by-category"
            title="By category"
            insight={topCat ? `${topCat.name} leads with ${topCat.value} of ${k.total} · click a slice to filter` : "Share of the achievements in view"}>
            {byCat.length ? (
              <div style={{ display: "grid", gridTemplateColumns: "minmax(150px, 190px) minmax(0, 1fr)", alignItems: "center", gap: SP.md }}>
                <div style={{ position: "relative", height: 190 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={byCat} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="92%" paddingAngle={byCat.length > 1 ? 3 : 0} cornerRadius={6} stroke="none"
                        startAngle={90} endAngle={-270} {...A(150, 1200)} onClick={(d) => setCat(c => c === d?.payload?.key ? "" : d?.payload?.key)}>
                        {byCat.map((s2, i) => <Cell key={i} fill={s2.color} fillOpacity={cat && cat !== s2.key ? 0.3 : 1} style={{ cursor: "pointer", outline: "none" }} />)}
                      </Pie>
                      <Tooltip content={(p) => <Tip {...p} T={T} />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                    <div style={{ ...TYPE.metric, fontSize: 24, color: T.text }}>{k.total}</div>
                    <div style={{ ...TYPE.label, color: T.muted }}>achieved</div>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                  {byCat.map(c => (
                    <button key={c.key} type="button" className="pmo-focusable" onClick={() => setCat(v => v === c.key ? "" : c.key)}
                      style={{ display: "grid", gridTemplateColumns: "10px minmax(0,1fr) auto", alignItems: "center", gap: 8, padding: "5px 6px", borderRadius: R.sm,
                        border: "none", cursor: "pointer", textAlign: "left", background: cat === c.key ? T.rowActive || T.rowHover : "transparent", opacity: cat && cat !== c.key ? 0.6 : 1 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 3, background: c.color }} />
                      <span style={{ ...TYPE.bodySm, color: T.textSoft, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</span>
                      <span style={{ ...TYPE.bodySm, fontWeight: 700, color: T.text, fontVariantNumeric: "tabular-nums" }}>{c.value}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : <div style={{ height: 160, display: "grid", placeItems: "center", ...TYPE.bodySm, color: T.muted }}>Nothing in this view.</div>}
          </ChartCard>
          <ChartCard T={T} icon={Users} color={DATA.positive} data-chart="credit"
            title="Credited to"
            insight={topCred && topCred.value ? `${topCred.name} appears on ${topCred.value} · an achievement counts for each person credited` : "Whole team or one or more PMO members"}>
            <div style={{ height: Math.max(CH, credSorted.length * 34 + 30) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={credSorted} layout="vertical" margin={{ top: 4, right: 28, left: 8, bottom: 0 }} barCategoryGap={9} barSize={16}>
                  <defs>{credSorted.map((d, i) => (
                    <linearGradient key={i} id={`paCr${i}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor={d.color} stopOpacity={0.6} /><stop offset="100%" stopColor={d.color} /></linearGradient>))}</defs>
                  <CartesianGrid stroke={T.border} horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={axis(T)} tickLine={false} axisLine={{ stroke: T.border }} />
                  <YAxis type="category" dataKey="name" width={compact ? 132 : 152} tickLine={false} axisLine={false} tick={<CredTick />} />
                  <Tooltip cursor={{ fill: T.rowHover }} content={(p) => <Tip {...p} T={T} />} />
                  <Bar dataKey="value" name="Achievements" radius={[0, 5, 5, 0]} {...AL(200, 900)} label={barValueLabel(T, (v) => v, { position: "right" })}>
                    {credSorted.map((d, i) => <Cell key={i} fill={`url(#paCr${i})`} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
          );
        })()}

        {/* Wave 3: the trophy wall: one shelf per category (most achievements first), newest first on it. */}
        <div style={{ display: "flex", alignItems: "baseline", gap: SP.sm, marginTop: SP.xs, flexWrap: "wrap" }}>
          <div style={{ fontFamily: brandSerif(), fontWeight: 600, fontSize: 20, color: T.text }}>Trophy wall</div>
          <div style={{ ...TYPE.caption, color: T.muted }}>{view.length} shown · by category, newest first · click one to read it</div>
        </div>
        {view.length === 0 ? (
          <div style={{ ...TYPE.bodySm, color: T.muted, padding: SP.lg, border: `1px dashed ${T.border}`, borderRadius: R.md, textAlign: "center" }}>No achievement matches these choices.</div>
        ) : (() => {
          const shelves = Object.keys(CATS).map(key => ({ key, list: view.filter(a => (CATS[a.category] ? a.category : "other") === key) }))
            .filter(x => x.list.length).sort((x, y) => y.list.length - x.list.length);
          let n = 0;
          return shelves.map(({ key, list }) => {
            const c = CATS[key], Icon = c.icon, val = list.reduce((s2, a) => s2 + (num(a.value_pkr) || 0), 0);
            return (
              <section key={key} data-trophy-shelf={key} style={{ display: "flex", flexDirection: "column", gap: SP.sm }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span aria-hidden="true" style={{ width: 28, height: 28, borderRadius: 99, display: "grid", placeItems: "center", background: `${c.color}2A`, border: `1px solid ${c.color}66` }}>
                    <Icon size={14} color={T.textOf(c.color)} /></span>
                  <span style={{ fontFamily: brandSerif(), fontWeight: 600, fontSize: 16.5, color: T.text }}>{c.label}</span>
                  <span style={{ ...TYPE.caption, color: T.muted, whiteSpace: "nowrap" }}>{list.length} achievement{list.length === 1 ? "" : "s"}{val ? ` · PKR ${fmtM(val)}` : ""}</span>
                  <span aria-hidden="true" style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${c.color}66, transparent)` }} />
                </div>
                <div style={{ display: "grid", gap: SP.md, gridTemplateColumns: compact ? "1fr" : "repeat(auto-fill, minmax(320px, 1fr))" }}>
                  {list.map(a => <Trophy3 key={a.id} T={T} compact={compact} a={a} i={n++} onOpen={setOpen} creditName={creditName} creditLabel={creditLabel} proj={projOf(a)} />)}
                </div>
                {/* The shelf ledge */}
                <div aria-hidden="true" style={{ height: 6, borderRadius: 3, marginTop: 2, marginBottom: SP.sm,
                  background: `linear-gradient(90deg, transparent, ${c.color}55 12%, ${BRAND.gold}66 50%, ${c.color}55 88%, transparent)`,
                  boxShadow: `0 6px 14px -8px ${c.color}` }} />
              </section>
            );
          });
        })()}
      </>)}

      {open && (
        <ReadAchievement T={T} compact={compact} a={open} creditName={creditName} creditLabel={creditLabel} proj={projOf(open)} people={people}
          onClose={() => setOpen(null)} onEdit={() => { setEdit(open); setOpen(null); }} onDelete={() => setConfirmDel(open)}
          onOpenProject={(a) => { setOpen(null); a.project_id ? onOpenProject?.(a.project_id) : onOpenPast?.(a.past_project_id); }} />
      )}
      {edit && <EditAchievement T={T} compact={compact} a={edit} creditName={creditName} projects={projects} past={past} supa={supa} tok={tok}
        onClose={() => setEdit(null)} onSaved={(row, isNew) => { setEdit(null); setRows(rs => [...(isNew ? [...rs, row] : rs.map(x => x.id === row.id ? row : x))]
          .sort((x, y) => (y.achieved_on.localeCompare(x.achieved_on)) || (y.created_at || "").localeCompare(x.created_at || ""))); setOpen(row); }} />}
      {confirmDel && (
        <Modal T={T} isMobile={compact} onClose={() => setConfirmDel(null)} icon={Trash2} width={460} title="Delete this achievement?" sub={fmtDay(confirmDel.achieved_on)}
          footer={<div style={{ display: "flex", gap: SP.sm, justifyContent: "flex-end", width: "100%" }}>
            <Button T={T} onClick={() => setConfirmDel(null)}>Cancel</Button>
            <Button T={T} variant="danger" icon={Trash2} data-confirm-delete onClick={() => { const a = confirmDel; setConfirmDel(null); remove(a); }}>Delete</Button>
          </div>}>
          <div style={{ ...TYPE.bodySm, color: T.text, overflowWrap: "anywhere" }}>{confirmDel.title}</div>
          <div style={{ ...TYPE.caption, color: T.muted, marginTop: 8 }}>It disappears from the page. The Activity Log keeps a record that it was deleted.</div>
        </Modal>
      )}
    </div>
    </div>
  );
}

/* Wave 3: a laurel of gold leaves around the hero's value figure (two arcs, breathing slowly). */
function Laurel({ size = 200, color = BRAND.gold }) {
  const leaves = [];
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < 8; i++) {
      const t = 0.12 + i * 0.1, ang = Math.PI * (0.5 + (side ? -1 : 1) * (0.18 + t * 0.62));
      const r = size * 0.42, cx = size / 2 + Math.cos(ang) * r, cy = size * 0.52 + Math.sin(ang) * r * 0.9;
      const rot = (ang * 180 / Math.PI) + (side ? -60 : 60);
      leaves.push(<ellipse key={`${side}-${i}`} cx={cx} cy={cy} rx={size * 0.055} ry={size * 0.022} fill={color}
        fillOpacity={0.35 + (i % 3) * 0.15} transform={`rotate(${rot} ${cx} ${cy})`} />);
    }
  }
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="pa-laurel" style={{ display: "block" }}>
      <path d={`M ${size * 0.14} ${size * 0.62} A ${size * 0.42} ${size * 0.38} 0 0 0 ${size * 0.86} ${size * 0.62}`} fill="none" stroke={color} strokeOpacity="0.35" strokeWidth="1.2" />
      {leaves}
    </svg>
  );
}

/* Wave 3: the milestone ribbon. Twelve month panels of the fiscal year in one flat band; each
   achievement is a medal stacked in its month, so medals never overlap (bug 50). Past months are
   lit, the current month carries the Today pill, later months fade. Phones: two rows of six.
   Hover (or focus) reads a medal in the line under the ribbon; click opens it. */
function MilestoneRibbon({ T, compact, dots, today, isCurrent, onOpen, anim }) {
  const [hot, setHot] = useState(null);
  const fyMonth = (iso) => (Number(String(iso).slice(5, 7)) + 5) % 12;   // Jul = 0 … Jun = 11
  const byM = Array.from({ length: 12 }, () => []);
  dots.forEach(({ a }) => { byM[fyMonth(a.achieved_on)].push(a); });
  byM.forEach(list => list.sort((p, q) => p.achieved_on.localeCompare(q.achieved_on)));
  const nowM = isCurrent ? fyMonth(today) : 12;
  const td = new Date(today + "T00:00:00"), dayFrac = (td.getDate() - 0.5) / new Date(td.getFullYear(), td.getMonth() + 1, 0).getDate();
  const MED = compact ? 22 : 26, CAP = compact ? 6 : 9;
  const perRow = compact ? 2 : 3;
  // Medal room per row of months (a phone half-year with nothing in it stays short).
  const medalsHOf = (m0, m1) => { const rows = Math.max(0, ...byM.slice(m0, m1).map(l => Math.ceil((Math.min(l.length, CAP) + (l.length > CAP ? 1 : 0)) / perRow)));
    return rows ? rows * (MED + 5) + 4 : 4; };
  const busiest = byM.reduce((b, l, i) => l.length > byM[b].length ? i : b, 0);
  const busiestUnique = byM[busiest].length > 1 && byM.filter(l => l.length === byM[busiest].length).length === 1;
  const halves = compact ? [[0, 6], [6, 12]] : [[0, 12]];
  const hotA = hot && dots.find(d => d.a.id === hot)?.a;
  const goldInk = T.mode === "light" ? (T.goldDeep || BRAND.goldDeep) : BRAND.gold;
  return (
    <div data-chart="timeline" data-pa-ribbon="" style={{ marginTop: 4 }}>
      {halves.map(([m0, m1]) => (
        <div key={m0} style={{ display: "grid", gridTemplateColumns: `repeat(${m1 - m0}, minmax(0, 1fr))`, gap: compact ? 3 : 4, marginTop: m0 ? SP.md : 0 }}>
          {byM.slice(m0, m1).map((list, j) => {
            const i = m0 + j, future = isCurrent && i > nowM, now = isCurrent && i === nowM;
            const shown = list.slice(0, CAP), more = list.length - shown.length;
            const lead = list.length ? (CATS[list[list.length - 1].category] || CATS.other).color : null;
            return (
              <div key={i} style={{ minWidth: 0, display: "flex", flexDirection: "column", paddingBottom: now ? 14 : 0 }}>
                <div style={{ height: medalsHOf(m0, m1), display: "flex", flexWrap: "wrap-reverse", alignContent: "flex-start", justifyContent: "center", gap: 5, padding: "0 2px 4px" }}>
                  {shown.map((a, k) => {
                    const c = CATS[a.category] || CATS.other, Icon = c.icon, on = hot === a.id;
                    return (
                      <button key={a.id} type="button" data-ribbon-medal={a.id} className="pa-medal pmo-focusable" onClick={() => onOpen(a)}
                        onMouseEnter={() => setHot(a.id)} onMouseLeave={() => setHot(h => h === a.id ? null : h)}
                        onFocus={() => setHot(a.id)} onBlur={() => setHot(h => h === a.id ? null : h)}
                        aria-label={`${a.title}, achieved ${fmtDay(a.achieved_on)}`}
                        style={{ width: MED, height: MED, flexShrink: 0, borderRadius: 99, padding: 0, cursor: "pointer", display: "grid", placeItems: "center",
                          border: `2px solid ${T.card}`, background: `radial-gradient(circle at 35% 30%, ${c.color}, ${c.color}CC 60%, ${c.color}99)`,
                          boxShadow: on ? `0 0 0 3px ${c.color}66, 0 6px 14px -4px ${c.color}` : `0 0 0 1px ${c.color}55, 0 3px 8px -4px ${c.color}`,
                          transform: on ? "translateY(-2px) scale(1.12)" : "none",
                          animation: anim ? `paRise 480ms ${160 + i * 45 + k * 40}ms both` : "none" }}>
                        <Icon size={MED * 0.46} color="#fff" />
                      </button>
                    );
                  })}
                  {more > 0 && <span title={`${more} more in this month`} style={{ height: MED, minWidth: MED, padding: "0 5px", borderRadius: 99, display: "grid", placeItems: "center",
                    background: T.card2, border: `1px solid ${T.border}`, ...TYPE.caption, fontSize: 10, fontWeight: 700, color: T.textSoft }}>+{more}</span>}
                </div>
                <div style={{ position: "relative", height: compact ? 30 : 34, borderRadius: 8, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                  background: future ? "transparent"
                    : list.length ? `linear-gradient(180deg, ${lead}${T.mode === "light" ? "2E" : "3D"}, ${lead}${T.mode === "light" ? "14" : "1A"})`
                    : (T.mode === "light" ? "rgba(16,42,71,0.05)" : "rgba(255,255,255,0.045)"),
                  border: future ? `1px dashed ${T.border}` : `1px solid ${now ? goldInk : list.length ? `${lead}66` : T.border}`,
                  boxShadow: now ? `0 0 0 1px ${goldInk}55, 0 0 16px -4px ${BRAND.gold}88` : "none", opacity: future ? 0.6 : 1 }}>
                  <span style={{ ...TYPE.caption, fontSize: compact ? 10 : 10.5, fontWeight: 700, color: now ? goldInk : list.length ? T.text : T.dim, lineHeight: 1.1 }}>{MONTHS[i]}</span>
                  <span style={{ ...TYPE.caption, fontSize: 9.5, color: list.length ? T.textOf(lead) : T.dim, lineHeight: 1.1, fontWeight: list.length ? 700 : 500, fontVariantNumeric: "tabular-nums" }}>
                    {list.length ? list.length : future ? "" : "·"}
                  </span>
                  {now && <span style={{ position: "absolute", top: "100%", marginTop: 2, left: `${Math.max(14, Math.min(86, dayFrac * 100))}%`, transform: "translateX(-50%)", padding: "0 6px",
                    borderRadius: 99, fontSize: 8.5, fontWeight: 800, letterSpacing: ".04em", lineHeight: "14px", whiteSpace: "nowrap",
                    background: T.mode === "light" ? BRAND.navy : BRAND.gold, color: T.mode === "light" ? "#fff" : "#0B2740" }}>TODAY</span>}
                </div>
              </div>
            );
          })}
        </div>
      ))}
      <div aria-live="polite" style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 22, marginTop: SP.sm, ...TYPE.caption, color: T.muted, minWidth: 0 }}>
        {hotA ? (() => { const c = CATS[hotA.category] || CATS.other; return (<>
          <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 99, background: c.color, flexShrink: 0 }} />
          <span style={{ color: T.textOf(c.color), fontWeight: 700, whiteSpace: "nowrap" }}>{fmtDay(hotA.achieved_on)} · {c.label}</span>
          <span style={{ color: T.text, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{hotA.title}</span>
        </>); })() : dots.length
          ? <span>{busiestUnique ? `${MONTHS[busiest]} is the busiest month with ${byM[busiest].length} · ` : ""}{compact ? "tap a medal to open it" : "hover a medal to read it, click to open"}</span>
          : <span>No achievements in this fiscal year yet.</span>}
      </div>
    </div>
  );
}

/* Wave 3: a trophy (one achievement) on the wall: a medallion with ribbon tails in the category's
   colour, the date as an engraved plate, the title in the display face. Same data and click as before. */
function Trophy3({ T, compact, a, i, onOpen, creditName, creditLabel, proj }) {
  const c = CATS[a.category] || CATS.other, Icon = c.icon, p = proj;
  const light = T.mode === "light";
  return (
    <div data-achievement={a.id} role="button" tabIndex={0} onClick={() => onOpen(a)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(a); } }}
      className="pa-card pa-rise pmo-focusable" aria-label={`${a.title}: open`}
      style={{ animationDelay: `${Math.min(i, 10) * 50}ms`, position: "relative", overflow: "hidden", cursor: "pointer", minWidth: 0, borderRadius: R.lg,
        background: `radial-gradient(120% 70% at 0% 0%, ${c.color}${light ? "1A" : "26"}, transparent 60%), ${T.card}`,
        border: `1px solid ${T.border}`, boxShadow: T.shadow, padding: compact ? SP.md : `${SP.lg}px ${SP.lg}px ${SP.md}px`,
        display: "flex", gap: compact ? 12 : 14 }}>
      <span className="pa-shine" aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: "40%", transform: "translateX(-120%)",
        background: `linear-gradient(100deg, transparent, ${c.color}22, transparent)`, pointerEvents: "none" }} />
      {/* Medallion with ribbon tails */}
      <span aria-hidden="true" style={{ position: "relative", width: compact ? 42 : 48, flexShrink: 0, height: compact ? 58 : 66 }}>
        <svg width={compact ? 42 : 48} height={compact ? 58 : 66} viewBox="0 0 48 66" style={{ position: "absolute", inset: 0 }}>
          <path d="M14 34 L8 62 L17 56 L22 64 L24 36 Z" fill={c.color} fillOpacity="0.75" />
          <path d="M34 34 L40 62 L31 56 L26 64 L24 36 Z" fill={c.color} fillOpacity="0.55" />
        </svg>
        <span className="pa-medallion" style={{ position: "absolute", left: 0, top: 0, width: compact ? 42 : 48, height: compact ? 42 : 48, borderRadius: 99, display: "grid", placeItems: "center",
          background: `conic-gradient(from 210deg, ${BRAND.gold}, ${c.color}, ${BRAND.gold}AA, ${c.color}, ${BRAND.gold})`, boxShadow: `0 8px 18px -8px ${c.color}` }}>
          <span style={{ width: compact ? 32 : 37, height: compact ? 32 : 37, borderRadius: 99, display: "grid", placeItems: "center",
            background: `radial-gradient(circle at 35% 30%, ${c.color}, ${c.color}CC 70%)`, border: "1px solid rgba(255,255,255,0.35)" }}>
            <Icon size={compact ? 16 : 18} color="#fff" />
          </span>
        </span>
      </span>
      <div style={{ minWidth: 0, flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span style={{ ...TYPE.caption, fontSize: 10, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: T.textOf(c.color) }}>{c.label}</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "0 7px", borderRadius: 4, ...TYPE.caption, fontSize: 10.5, color: T.textSoft,
            background: light ? "rgba(16,42,71,0.05)" : "rgba(255,255,255,0.06)", border: `1px solid ${T.border}` }}>
            <CalendarCheck size={10} /> {fmtDay(a.achieved_on)}</span>
        </div>
        <div style={{ fontFamily: brandSerif(), fontWeight: 600, fontSize: compact ? 15.5 : 16.5, color: T.text, lineHeight: 1.3, overflowWrap: "anywhere" }}>{a.title}</div>
        {a.details && <div style={{ ...TYPE.bodySm, color: T.textSoft, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{a.details}</div>}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: "auto", paddingTop: 4 }}>
          <CreditStack T={T} keys={creditsOf(a)} creditName={creditName} label={creditLabel(a)} />
          {num(a.value_pkr) ? <Chip T={T} c={DATA.positive} icon={Coins}>PKR {fmtM(a.value_pkr)}</Chip> : null}
          {p && <Chip T={T} c={DATA.violet} icon={FolderOpen}>{p.code || p.name.slice(0, 24)}</Chip>}
        </div>
      </div>
    </div>
  );
}

function ReadAchievement({ T, compact, a, creditName, creditLabel, proj, people, onClose, onEdit, onDelete, onOpenProject }) {
  const c = CATS[a.category] || CATS.other, Icon = c.icon;
  return (
    <Modal T={T} isMobile={compact} onClose={onClose} icon={Icon} width={640} title={a.title} sub={c.label}
      footer={<div style={{ display: "flex", gap: SP.sm, alignItems: "center", width: "100%" }}>
        <Button T={T} variant="danger" size="sm" icon={Trash2} onClick={onDelete}>Delete</Button>
        <span style={{ flex: 1 }} />
        <Button T={T} icon={Pencil} onClick={onEdit} data-edit-achievement>Edit</Button>
        <Button T={T} variant="primary" onClick={onClose}>Close</Button>
      </div>}>
      <div data-pa-reading="">
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderRadius: R.lg, background: `linear-gradient(120deg, ${c.color}26, transparent)`,
          border: `1px solid ${c.color}55` }}>
          <span style={{ width: 42, height: 42, borderRadius: 12, display: "grid", placeItems: "center", background: c.color, flexShrink: 0 }}><CalendarCheck size={20} color="#fff" /></span>
          <div>
            <div style={{ ...TYPE.label, fontSize: 10, color: T.textOf(c.color) }}>Achieved on</div>
            <div data-achieved-on style={{ ...TYPE.h3, fontSize: 17, color: T.text }}>{fmtLong(a.achieved_on)}</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: SP.md }}>
          <CreditStack T={T} keys={creditsOf(a)} creditName={creditName} label={creditLabel(a, true)} big />
          {num(a.value_pkr) ? <Chip T={T} c={DATA.positive} icon={Coins}>PKR {fmt(a.value_pkr)}</Chip> : null}
          {proj && (
            <button onClick={() => onOpenProject(a)} className="pmo-focusable" style={{ border: "none", background: "none", padding: 0, cursor: "pointer" }}>
              <Chip T={T} c={DATA.violet} icon={FolderOpen}>{proj.code ? `${proj.code} · ` : ""}{proj.name}</Chip>
            </button>
          )}
        </div>
        <div style={{ ...TYPE.label, fontSize: 10, color: T.dim, marginTop: SP.lg }}>Details</div>
        <div style={{ ...TYPE.body, color: a.details ? T.text : T.dim, marginTop: 6, whiteSpace: "pre-wrap", overflowWrap: "anywhere", lineHeight: 1.65, fontStyle: a.details ? "normal" : "italic" }}>
          {a.details || "No details yet. Press Edit to add them."}
        </div>
        <div style={{ ...TYPE.caption, color: T.dim, marginTop: SP.lg }}>Added {fmtStamp(a.created_at)}{people[a.created_by] ? ` by ${people[a.created_by]}` : ""}</div>
      </div>
    </Modal>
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

function EditAchievement({ T, compact, a, creditName, projects, past, supa, tok, onClose, onSaved }) {
  const isNew = !a.id;
  const [f, setF] = useState({
    title: a.title || "", achieved_on: a.achieved_on || todayPkt(), details: a.details || "", category: a.category || "delivery", credits: creditsOf(a),
    proj: a.project_id ? `p:${a.project_id}` : a.past_project_id ? `x:${a.past_project_id}` : "", value: a.value_pkr != null ? fmt(a.value_pkr) : "",
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const set = (k, v) => setF(s => ({ ...s, [k]: v }));
  const box = { width: "100%", boxSizing: "border-box", padding: "8px 10px", borderRadius: R.sm, border: `1px solid ${T.border}`, background: T.surface,
    color: T.text, fontSize: 13, fontFamily: TYPE.body.fontFamily, outline: "none" };
  const money = (s) => { const t = String(s ?? "").replace(/[,\s]/g, ""); return t === "" ? null : Number(t); };

  const save = async () => {
    if (!f.title.trim()) return setMsg("Write what was achieved.");
    if (!f.achieved_on) return setMsg("Pick the date it was achieved.");
    const v = money(f.value);
    if (v !== null && !(v >= 0)) return setMsg("Value must be an amount in rupees (numbers only).");
    const body = { title: f.title.trim(), achieved_on: f.achieved_on, details: f.details.trim() || null, category: f.category, credits: f.credits, value_pkr: v,
      project_id: f.proj.startsWith("p:") ? f.proj.slice(2) : null, past_project_id: f.proj.startsWith("x:") ? f.proj.slice(2) : null };
    setBusy(true); setMsg(null);
    try {
      const r = await supa(isNew ? "/rest/v1/pmo_achievements?select=*" : `/rest/v1/pmo_achievements?id=eq.${a.id}&select=*`,
        { method: isNew ? "POST" : "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(body) }, tok);
      if (!Array.isArray(r) || !r[0]) throw new Error("not saved");
      onSaved(r[0], isNew);
    } catch { setBusy(false); setMsg("Could not save. Check the connection and try again."); }
  };

  return (
    <Modal T={T} isMobile={compact} onClose={busy ? undefined : onClose} icon={Trophy} width={640}
      title={isNew ? "Add an achievement" : "Edit achievement"} sub="PMO Achievements"
      footer={<div style={{ display: "flex", gap: SP.sm, alignItems: "center", width: "100%", flexWrap: "wrap" }}>
        <span style={{ flex: 1, ...TYPE.caption, color: T.textOf(DATA.danger) }}>{msg}</span>
        <Button T={T} onClick={onClose} disabled={busy}>Cancel</Button>
        <Button T={T} variant="primary" onClick={save} loading={busy} data-save>{isNew ? "Add" : "Save"}</Button>
      </div>}>
      <div data-pa-edit style={{ display: "grid", gridTemplateColumns: compact ? "1fr" : "1fr 1fr", gap: SP.md }}>
        <L T={T} label="Achievement" wide><EnhanceAI T={T} supa={supa} token={tok} compact={compact} field="title" context="achievement" value={f.title} onApply={(t) => set("title", t)}><input value={f.title} onChange={e => set("title", e.target.value)} style={box} placeholder="e.g. QIE Campus renovation handed over" autoFocus data-field="title" /></EnhanceAI></L>
        <L T={T} label="Achieved on"><DateField T={T} value={f.achieved_on} onChange={(v) => set("achieved_on", v)} clearable={false} required aria-label="Achieved on" data-field="achieved_on" /></L>
        <L T={T} label="Category">
          <select value={f.category} onChange={e => set("category", e.target.value)} style={box} data-field="category">
            {Object.entries(CATS).map(([key, c]) => <option key={key} value={key}>{c.label}</option>)}
          </select>
        </L>
        {/* a set of buttons, so a plain <div> (a <label> would press the first one on a stray click) */}
        <div data-field="credits" role="group" aria-label="Credited to" style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
          <span style={{ ...TYPE.label, fontSize: 9.5, color: T.dim }}>Credited to <span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 500 }}>· pick one or more, or the whole team</span></span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {CREDITS.map(c => {
              const team = c.key === "team", on = team ? f.credits.length === 0 : f.credits.includes(c.key), col = CREDIT_COLOR[c.key] || DATA.info;
              return (
                <button key={c.key} type="button" role="checkbox" aria-checked={on} data-credit={c.key} className="pmo-focusable pa-credit"
                  onClick={() => set("credits", team ? [] : on ? f.credits.filter(k => k !== c.key) : MEMBER_KEYS.filter(k => k === c.key || f.credits.includes(k)))}
                  style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 12px 5px 5px", borderRadius: R.pill, cursor: "pointer", fontFamily: TYPE.body.fontFamily,
                    ...TYPE.caption, fontWeight: 700, color: on ? T.text : T.textSoft, transition: `all ${MOTION.fast}`,
                    border: `1.5px solid ${on ? col : T.border}`, background: on ? `${col}24` : T.surface, boxShadow: on ? `0 6px 16px -10px ${col}` : "none" }}>
                  <span style={{ width: 24, height: 24, borderRadius: 99, display: "grid", placeItems: "center", flexShrink: 0, fontSize: 9.5, fontWeight: 800, color: "#fff",
                    background: team ? `linear-gradient(140deg, ${BRAND.gold}, ${BRAND.goldDeep})` : `linear-gradient(140deg, ${col}, ${col}aa)`, opacity: on ? 1 : 0.75 }}>
                    {team ? <Users size={12} /> : nameInitials(creditName(c.key))}</span>
                  {team ? "Whole PMO team" : shortName(creditName(c.key))}
                  {on && <Check size={13} color={T.textOf(col)} strokeWidth={3} />}
                </button>
              );
            })}
          </div>
        </div>
        <L T={T} label="Value in PKR (optional)" hint={money(f.value) ? `PKR ${fmt(money(f.value))}` : "Savings or value delivered"}>
          <input inputMode="numeric" value={f.value} onChange={e => set("value", e.target.value)} style={box} placeholder="e.g. 2,500,000" data-field="value" />
        </L>
        <L T={T} label="Project (optional)" wide>
          <select value={f.proj} onChange={e => set("proj", e.target.value)} style={box} data-field="project">
            <option value="">No project</option>
            <optgroup label="FY 26-27 projects">{projects.map(p => <option key={p.id} value={`p:${p.id}`}>{p.code ? `${p.code} · ` : ""}{p.name}</option>)}</optgroup>
            <optgroup label="Past projects">{past.map(p => <option key={p.id} value={`x:${p.id}`}>{p.code ? `${p.code} · ` : ""}{p.name}{p.fiscal_year ? ` · ${p.fiscal_year}` : ""}</option>)}</optgroup>
          </select>
        </L>
        <L T={T} label="Details" wide hint={`${f.details.length} / 5000`}>
          <EnhanceAI T={T} supa={supa} token={tok} compact={compact} field="details" context="achievement" value={f.details} onApply={(t) => set("details", t.slice(0, 5000))}>
            <textarea value={f.details} onChange={e => set("details", e.target.value.slice(0, 5000))} rows={7} style={{ ...box, resize: "vertical", lineHeight: 1.55 }}
              placeholder="What was achieved, why it matters, who was involved…" data-field="details" />
          </EnhanceAI>
        </L>
      </div>
    </Modal>
  );
}

// Credited members as overlapping avatars and a label ("Whole PMO team" when none is named).
function CreditStack({ T, keys, creditName, label, big }) {
  const sz = big ? 26 : 22;
  return (
    <span data-credit-stack="" title={keys.length ? keys.map(k => creditName(k)).join(", ") : "Whole PMO team"}
      style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "2px 10px 2px 3px", borderRadius: R.pill, maxWidth: "100%",
        background: `${keys.length ? DATA.info : BRAND.gold}14`, border: `1px solid ${keys.length ? DATA.info : BRAND.gold}44` }}>
      <span style={{ display: "inline-flex", flexShrink: 0 }}>
        {(keys.length ? keys : ["team"]).slice(0, 5).map((k, i) => (
          <span key={k} style={{ width: sz, height: sz, borderRadius: 99, marginLeft: i ? -7 : 0, display: "grid", placeItems: "center", fontSize: big ? 10 : 9, fontWeight: 800, color: "#fff",
            border: `2px solid ${T.card}`, zIndex: 5 - i, position: "relative",
            background: k === "team" ? `linear-gradient(140deg, ${BRAND.gold}, ${BRAND.goldDeep})` : `linear-gradient(140deg, ${CREDIT_COLOR[k]}, ${CREDIT_COLOR[k]}aa)` }}>
            {k === "team" ? <Users size={big ? 12 : 11} /> : nameInitials(creditName(k))}</span>
        ))}
      </span>
      <span style={{ ...TYPE.caption, fontSize: big ? 12 : 10.5, fontWeight: 700, color: T.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
    </span>
  );
}
