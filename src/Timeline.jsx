import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { CalendarRange, ChevronRight, ChevronDown, AlertTriangle, Search, X } from "lucide-react";
import { TYPE, SP, R, MOTION, STAGE_META, BRAND, DATA } from "./theme.js";
import { Select, Input, CAN_HOVER } from "./ui.jsx";
import { ChartCard } from "./ds.jsx";

/* ═══════════════════════════════════════════════════════════════════════════
   PORTFOLIO TIMELINE

   One bar per project against a month axis, grouped by campus. Built on the
   planned dates the portfolio already holds, so it needs nothing from the
   project managers and no new tables.

   A third of the portfolio cannot be drawn — 28 projects have a planned start
   and no end, 11 have no dates at all. Those are listed under the chart rather
   than dropped, because a timeline that quietly shows 75 of 114 projects is
   worse than no timeline: it reads as complete.
   ═══════════════════════════════════════════════════════════════════════════ */

const DAY = 86400000;
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const d0 = (s) => { const d = new Date(s + "T00:00:00"); return isNaN(d) ? null : d; };
const monthStart = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
const fmtD = (d) => d ? d.toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" }) : "—";
const fmtM = (n) => (n == null || n === "") ? "—"
  : (parseFloat(n)/1e6).toLocaleString("en", { minimumFractionDigits:1, maximumFractionDigits:1 }) + "M";

export function PortfolioTimeline({ T, session, supa, onSelectProject, isCompact }) {
  const [rows, setRows]   = useState(null);
  const [err, setErr]     = useState(null);
  const [q, setQ]         = useState("");
  const [campus, setCampus] = useState("");
  const [stage, setStage]   = useState("");
  const [collapsed, setCollapsed] = useState({});
  const [hover, setHover] = useState(null);
  const scroller = useRef(null);
  const didCentre = useRef(false);

  useEffect(() => {
    let alive = true;
    Promise.all([
      supa("/rest/v1/projects?portfolio=eq.capex&select=id,code,name,campus,workflow_stage,"
         + "start_date,end_date,actual_start_date,actual_end_date,pct_complete,bac,amount_released"
         + "&order=campus.asc,start_date.asc", {}, session.access_token),
      // Where a project has been broken down, its bar should show where the
      // work actually sits rather than the single date pair someone typed at
      // approval. A failure here must not cost the chart.
      supa("/rest/v1/project_task_rollup?select=*", {}, session.access_token).catch(() => []),
    ]).then(([ps, roll]) => {
      if (!alive) return;
      const byProject = Object.fromEntries((roll || []).map(r => [r.project_id, r]));
      setRows((Array.isArray(ps) ? ps : []).map(p => ({ ...p, _roll: byProject[p.id] || null })));
    }).catch(e => { if (alive) { setErr(e.message); setRows([]); } });
    return () => { alive = false; };
  }, [session.access_token]);

  const campuses = useMemo(
    () => [...new Set((rows||[]).map(r => r.campus).filter(Boolean))].sort(), [rows]);

  const { scheduled, unscheduled } = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const keep = (r) => (!campus || r.campus === campus)
      && (!stage || r.workflow_stage === stage)
      && (!needle || `${r.code||""} ${r.name||""}`.toLowerCase().includes(needle));
    const s = [], u = [];
    (rows||[]).filter(keep).forEach(r => {
      const pa = d0(r.start_date), pb = d0(r.end_date);
      const ta = d0(r._roll?.tasks_start), tb = d0(r._roll?.tasks_end);
      const hasTasks = !!(ta && tb && tb >= ta);
      // Tasks win where they exist; the committed dates are still carried so
      // the two can be shown against each other.
      const a = hasTasks ? ta : pa, b = hasTasks ? tb : pb;
      (a && b && b >= a)
        ? s.push({ ...r, _s:a, _e:b, _pa:pa, _pb:pb, _tasks:hasTasks })
        : u.push(r);
    });
    return { scheduled:s, unscheduled:u };
  }, [rows, q, campus, stage]);

  // Legend chips: how many drawable projects sit at each stage, before the
  // stage filter (so a chip can switch the filter on and off).
  const stageCounts = useMemo(() => {
    const needle = q.trim().toLowerCase(), m = {};
    (rows||[]).forEach(r => {
      if (campus && r.campus !== campus) return;
      if (needle && !`${r.code||""} ${r.name||""}`.toLowerCase().includes(needle)) return;
      m[r.workflow_stage] = (m[r.workflow_stage] || 0) + 1;
    });
    return m;
  }, [rows, q, campus]);
  const lateN = scheduled.filter(r => r._e < new Date() && r.workflow_stage !== "closed").length;

  // The axis spans whatever the data actually covers, snapped to whole months,
  // with a month of air either side so bars never touch the frame.
  const axis = useMemo(() => {
    if (!scheduled.length) return null;
    let lo = scheduled[0]._s, hi = scheduled[0]._e;
    scheduled.forEach(r => {
      [r._s, r._e, r._pa, r._pb].forEach(d => { if (d) { if (d < lo) lo = d; if (d > hi) hi = d; } });
    });
    const today = new Date();
    if (today < lo) lo = today;
    if (today > hi) hi = today;
    const from = addMonths(monthStart(lo), -1);
    const to   = addMonths(monthStart(hi), 2);
    const months = [];
    for (let d = new Date(from); d < to; d = addMonths(d, 1)) months.push(new Date(d));
    return { from, to, months, span: (to - from) / DAY };
  }, [scheduled]);

  // Months share the width there is (the chart used to stop at a fixed 58 px a
  // month and leave a dead strip on wide screens); narrow screens scroll.
  const [boxW, setBoxW] = useState(0);
  useEffect(() => {
    const el = scroller.current; if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setBoxW(el.clientWidth)); ro.observe(el); setBoxW(el.clientWidth);
    return () => ro.disconnect();
  }, [!!axis]);   // eslint-disable-line react-hooks/exhaustive-deps
  const NAMEW0 = isCompact ? 132 : 250;
  const COLW = Math.max(isCompact ? 44 : 58,
    axis && boxW ? (boxW - NAMEW0 - 2) / axis.months.length : 0);   // px per month
  const chartW = axis ? axis.months.length * COLW : 0;
  const xOf = useCallback((date) => axis ? ((date - axis.from)/DAY) / axis.span * chartW : 0,
    [axis, chartW]);

  // Open on today rather than on January, which is usually empty.
  useEffect(() => {
    if (!axis || didCentre.current || !scroller.current) return;
    didCentre.current = true;
    scroller.current.scrollLeft = Math.max(0, xOf(new Date()) - scroller.current.clientWidth*0.35);
  }, [axis, xOf]);

  const groups = useMemo(() => {
    const m = {};
    scheduled.forEach(r => { (m[r.campus || "— No campus —"] ||= []).push(r); });
    return Object.entries(m).sort((a,b) => a[0].localeCompare(b[0]));
  }, [scheduled]);

  const NAMEW = NAMEW0;
  const ROWH  = isCompact ? 32 : 36;
  const BARH  = isCompact ? 14 : 18;
  const today = new Date();
  const todayLabel = `Today · ${today.getDate()} ${MONTHS[today.getMonth()]}`;
  const GOLDC = BRAND.gold;
  const todayX = axis ? xOf(new Date()) : 0;
  const totalRows = scheduled.length;

  if (rows === null) return <div style={{ padding:SP.xxl, color:T.muted, fontSize:13 }}>Loading timeline…</div>;

  return (
    <div data-tour="timeline" style={{ padding: isCompact ? SP.md : SP.lg, minWidth:0 }}>
      {/* ── Controls ─────────────────────────────────────────────────────── */}
      <div style={{ display:"flex", gap:SP.sm, flexWrap:"wrap", alignItems:"center", marginBottom:SP.md }}>
        <Input T={T} icon={Search} value={q} onChange={e => setQ(e.target.value)}
          onClear={() => setQ("")} placeholder="Search projects…"
          style={{ flex:"0 1 260px", minWidth:150 }} />
        <Select T={T} value={campus} onChange={e => setCampus(e.target.value)} data-tour="timeline-campus">
          <option value="">All campuses</option>
          {campuses.map(c => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Select T={T} value={stage} onChange={e => setStage(e.target.value)}>
          <option value="">All stages</option>
          {Object.entries(STAGE_META).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
        </Select>
        <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:12, flexWrap:"wrap" }}>
          {scheduled.some(r => r._tasks) && (
            <div style={{ display:"flex", alignItems:"center", gap:10, ...TYPE.caption, color:T.dim }}>
              <span style={{ display:"inline-flex", alignItems:"center", gap:5 }}>
                <span style={{ width:16, height:9, borderRadius:2, background:`${BRAND.blueBright}66`,
                  border:`1px solid ${BRAND.blueBright}` }} /> from tasks
              </span>
              <span style={{ display:"inline-flex", alignItems:"center", gap:5 }}>
                <span style={{ width:16, height:9, borderRadius:2,
                  border:`1px dashed ${T.borderStrong}` }} /> committed plan
              </span>
            </div>
          )}
          <div data-tour="timeline-caption" style={{ ...TYPE.caption, color:T.muted }}>
            {scheduled.length} scheduled
            {unscheduled.length > 0 && <> · <span style={{ color:T.textOf(DATA.warning) }}>{unscheduled.length} without dates</span></>}
          </div>
        </div>
      </div>

      {/* Wave 2: the Gantt sits in the shared ChartCard frame (title, insight, legend). */}
      <ChartCard T={T} data-chart="timeline" icon={CalendarRange} color={BRAND.gold} pad={isCompact ? SP.md : SP.lg}
        title="Portfolio timeline"
        insight={axis
          ? `${scheduled.length} project${scheduled.length === 1 ? "" : "s"} on the chart${lateN ? ` · ${lateN} past their planned end` : ""} · ${groups.length} campus${groups.length === 1 ? "" : "es"} · click a bar to open it`
          : "Nothing to draw for these filters"}>
      {/* Stage legend: what each bar colour means, and a quick stage filter. */}
      <div data-legend="timeline-stages" style={{ display:"flex", flexWrap:"wrap", alignItems:"center", gap:6, marginBottom:SP.md }}>
        {Object.entries(STAGE_META).filter(([k]) => stageCounts[k]).map(([k, v]) => {
          const on = stage === k;
          return (
            <button key={k} type="button" className="pmo-focusable pmo-btn" aria-pressed={on}
              title={on ? "Show every stage" : `Show only ${v.label}`}
              onClick={() => setStage(on ? "" : k)}
              style={{ display:"inline-flex", alignItems:"center", gap:isCompact ? 4 : 6, padding:isCompact ? "2px 8px 2px 6px" : "3px 10px 3px 8px", borderRadius:R.pill,
                border:`1px solid ${on ? v.color : T.border}`, background: on ? `${v.color}22` : "transparent",
                color: on ? T.text : T.muted, cursor:"pointer", ...TYPE.caption, fontFamily:TYPE.body.fontFamily,
                opacity: stage && !on ? 0.6 : 1, transition:`opacity ${MOTION.fast}, background ${MOTION.fast}` }}>
              <span style={{ width:14, height:8, borderRadius:2, background:`${v.color}D9` }} />
              {isCompact ? v.short || v.label : v.label}<span style={{ color:T.dim }}>{stageCounts[k]}</span>
            </button>
          );
        })}
        {lateN > 0 && (
          <span title="Planned end has passed and the project is not closed"
            style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"3px 10px 3px 8px", ...TYPE.caption, color:T.muted }}>
            <span style={{ width:14, height:8, borderRadius:2, border:`1px solid ${DATA.danger}`,
              background:`repeating-linear-gradient(135deg, ${DATA.danger}CC 0 2px, ${DATA.danger}33 2px 4px)` }} />
            {isCompact ? "Late" : "Past planned end"}<span style={{ color:T.dim }}>{lateN}</span>
          </span>
        )}
        <span style={{ display:"inline-flex", alignItems:"center", gap:6, ...TYPE.caption, color:T.muted, marginLeft:4 }}>
          <span style={{ width:2, height:12, background:`repeating-linear-gradient(to bottom, ${GOLDC} 0 3px, transparent 3px 5px)` }} /> today
        </span>
      </div>

      {err && <div style={{ fontSize:12.5, color:T.textOf(T.danger), marginBottom:SP.md }}>{err}</div>}

      {!axis ? (
        <div style={{ padding:SP.xxl, textAlign:"center", color:T.muted, fontSize:13,
          background:T.surface, border:`1px solid ${T.border}`, borderRadius:R.lg }}>
          No projects with both a planned start and end date match these filters.
        </div>
      ) : (
        <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:R.md,
          overflow:"hidden" }}>
          <div ref={scroller} className="pmo-scroll" style={{ overflowX:"auto", overflowY:"visible" }}>
            <div style={{ minWidth: NAMEW + chartW }}>

              {/* ── Month axis ────────────────────────────────────────────── */}
              <div style={{ display:"flex", position:"sticky", top:0, zIndex:3,
                background:T.surfaceRaised, borderBottom:`1px solid ${T.borderStrong}` }}>
                <div style={{ width:NAMEW, flexShrink:0, position:"sticky", left:0, zIndex:4,
                  background:T.surfaceRaised, borderRight:`1px solid ${T.borderStrong}`,
                  padding:"8px 12px", ...TYPE.label, color:T.muted }}>Project</div>
                <div style={{ position:"relative", width:chartW, height:50 }}>
                  {axis.months.map((m, i) => {
                    const jan = m.getMonth() === 0, qtr = m.getMonth() % 3 === 0;
                    return (
                      <div key={i} style={{ position:"absolute", left:i*COLW, top:0, width:COLW, height:30,
                        borderLeft:`1px solid ${jan ? T.borderStrong : qtr ? T.borderStrong : T.border}`,
                        display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center" }}>
                        <span style={{ fontSize:10.5, color:T.text, fontWeight: jan ? 700 : 500 }}>{MONTHS[m.getMonth()]}</span>
                        {(jan || i === 0) && <span style={{ fontSize:9, color:T.dim }}>{m.getFullYear()}</span>}
                      </div>
                    );
                  })}
                  {/* Wave 2: the Today rule's pill (gold, so it never reads as "late"). */}
                  {todayX > 0 && todayX < chartW && (
                    <span data-today="" style={{ position:"absolute", left: Math.min(Math.max(todayX, 46), chartW - 46), bottom:3, transform:"translateX(-50%)",
                      padding:"1px 8px", borderRadius:R.pill, whiteSpace:"nowrap", fontSize:10, fontWeight:700, letterSpacing:".02em",
                      background: T.mode === "light" ? BRAND.navy : GOLDC, color: T.mode === "light" ? "#FFFFFF" : "#0B2740",
                      boxShadow:`0 0 12px ${GOLDC}66`, zIndex:2 }}>{todayLabel}</span>
                  )}
                </div>
              </div>

              {/* ── Rows ──────────────────────────────────────────────────── */}
              <div style={{ position:"relative" }}>
                {/* today marker, drawn once behind every row */}
                {todayX > 0 && todayX < chartW && (
                  <div aria-hidden="true" className="ds-breathe" style={{ position:"absolute", top:0, bottom:0,
                    left: NAMEW + todayX - 1, width:2, zIndex:2, pointerEvents:"none",
                    background:`repeating-linear-gradient(to bottom, ${GOLDC} 0 6px, transparent 6px 10px)`,
                    boxShadow:`0 0 10px ${GOLDC}55`, animationDuration:"4.5s" }} />
                )}

                {(() => { let drawn = 0; return groups.map(([name, list]) => {
                  const shut = collapsed[name];
                  return (
                    <div key={name}>
                      {/* The band spans the full chart width, but only the label
                          is pinned — making the whole row sticky leaves the text
                          anchored to the scrolled content and it slides away. */}
                      <div onClick={() => setCollapsed(c => ({ ...c, [name]: !c[name] }))}
                        style={{ display:"flex", alignItems:"center", background:T.card2,
                          borderTop:`1px solid ${T.border}`, borderBottom:`1px solid ${T.border}`,
                          cursor:"pointer", height:30 }}>
                        <div style={{ position:"sticky", left:0, zIndex:3, display:"flex",
                          alignItems:"center", gap:6, padding:"0 12px", height:"100%",
                          width:NAMEW, boxSizing:"border-box", background:T.card2,
                          borderRight:`1px solid ${T.border}` }}>
                          {shut ? <ChevronRight size={13} color={T.muted} /> : <ChevronDown size={13} color={T.muted} />}
                          <span style={{ ...TYPE.label, color:T.text, overflow:"hidden",
                            textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{name}</span>
                          <span style={{ ...TYPE.caption, color:T.dim, marginLeft:"auto" }}>{list.length}</span>
                        </div>
                      </div>

                      {!shut && list.map(r => { const rowNo = drawn++;
                        const meta = STAGE_META[r.workflow_stage] || {};
                        const x = xOf(r._s), w = Math.max(4, xOf(r._e) - xOf(r._s));
                        const late = r._e < new Date() && r.workflow_stage !== "closed";
                        const clr = late ? DATA.danger : (meta.color || BRAND.blue);
                        const pct = Math.max(0, Math.min(100,
                          parseFloat(r._tasks ? (r._roll.weighted_pct ?? 0) : r.pct_complete) || 0));
                        // Days beyond what was committed, from the tasks.
                        const slip = r._tasks && r._pb ? Math.round((r._e - r._pb)/DAY) : 0;
                        const stale = r._roll?.last_updated
                          ? Math.floor((Date.now() - new Date(r._roll.last_updated))/DAY) : null;
                        // The card is positioned against the viewport, not the
                        // row: overflow-y computes to auto once overflow-x is
                        // auto, so anything drawn inside the scroller is clipped
                        // at whichever edge it reaches first.
                        const on = CAN_HOVER ? {
                          onMouseEnter:(e) => setHover({ id:r.id, x:e.clientX, y:e.clientY }),
                          onMouseMove:(e) => setHover(h => h && h.id === r.id ? { ...h, x:e.clientX, y:e.clientY } : h),
                          onMouseLeave:() => setHover(null) } : {};
                        return (
                          <div key={r.id} data-project-id={r.id} {...on} onClick={() => onSelectProject?.(r.id)}
                            style={{ display:"flex", cursor:"pointer", position:"relative",
                              background: hover?.id === r.id ? T.surfaceRaised : "transparent",
                              transition:`background ${MOTION.fast}` }}>
                            <div style={{ width:NAMEW, flexShrink:0, position:"sticky", left:0, zIndex:1,
                              background: hover?.id === r.id ? T.surfaceRaised : T.surface,
                              borderRight:`1px solid ${T.border}`, borderBottom:`1px solid ${T.border}`,
                              padding:"4px 12px", height:ROWH, boxSizing:"border-box", overflow:"hidden" }}>
                              {!isCompact && <div style={{ fontSize:9.5, color:T.dim, fontFamily:"monospace", lineHeight:1.1 }}>
                                {r.code && r.code !== "-" ? r.code : "\u00A0"}
                              </div>}
                              {/* Phones: two lines of name instead of code + one cut line. */}
                              <div title={r.name} style={{ fontSize:11.5, color:T.text, lineHeight:1.25, overflow:"hidden", overflowWrap:"anywhere",
                                ...(isCompact ? { display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", fontSize:11 } : { textOverflow:"ellipsis", whiteSpace:"nowrap" }) }}>
                                {r._tasks && (
                                  <span title={`${r._roll.task_count} tasks`}
                                    style={{ color:BRAND.blueBright, marginRight:4 }}>▤</span>
                                )}
                                {slip > 0 && (
                                  <span title={`${slip} days beyond the committed end date`}
                                    style={{ color:T.textOf(DATA.danger), fontWeight:700, marginRight:4 }}>+{slip}d</span>
                                )}
                                {r.name}
                              </div>
                            </div>

                            <div style={{ position:"relative", width:chartW, height:ROWH,
                              borderBottom:`1px solid ${T.border}`, flexShrink:0 }}>
                              {axis.months.map((m, i) => (
                                <div key={i} style={{ position:"absolute", left:i*COLW, top:0, bottom:0, width:1,
                                  background: m.getMonth() % 3 === 0 ? T.borderStrong : T.border, opacity: m.getMonth() % 3 === 0 ? .7 : .45 }} />
                              ))}
                              {/* The committed dates, behind. Only drawn when the
                                  project has tasks and the two actually differ —
                                  otherwise it is a shadow of itself. */}
                              {r._tasks && r._pa && r._pb &&
                               (r._pa.getTime() !== r._s.getTime() || r._pb.getTime() !== r._e.getTime()) && (
                                <div title="Committed plan"
                                  style={{ position:"absolute", left:xOf(r._pa), top:(ROWH-BARH-4)/2,
                                    width:Math.max(3, xOf(r._pb) - xOf(r._pa)), height:BARH+4,
                                    borderRadius:4, border:`1px dashed ${T.borderStrong}`,
                                    background:"transparent", pointerEvents:"none" }} />
                              )}
                              <div style={{ position:"absolute", left:x, top:(ROWH-BARH)/2, width:w, height:BARH,
                                borderRadius:5, border:`1px solid ${clr}AA`, overflow:"hidden",
                                boxShadow: hover?.id === r.id ? `0 4px 14px -4px ${clr}AA` : "none", transition:`box-shadow ${MOTION.fast}`,
                                // Late bars are hatched, so they never read as the
                                // (also red) "PDD Not Submitted" stage.
                                background: late
                                  ? `repeating-linear-gradient(135deg, ${clr}55 0 3px, ${clr}1A 3px 6px)`
                                  : `${clr}2E` }}>
                                {pct > 0 && (
                                  <div className="ds-grow" style={{ position:"absolute", left:0, top:0, bottom:0,
                                    width:`${pct}%`, background:`linear-gradient(90deg, ${clr}CC, ${clr})` }} />
                                )}
                              </div>
                              {/* On the page itself: the section around the chart keeps an entrance transform, which a fixed card would be placed against. */}
                              {hover?.id === r.id && createPortal(
                                <div data-tour="timeline-card" className="pmo-scale" style={{ position:"fixed", zIndex:60,
                                  left: Math.min(hover.x + 16, window.innerWidth - 268),
                                  top:  Math.min(hover.y + 14, window.innerHeight - 206),
                                  width:250,
                                  background:T.surfaceFloat, border:`1px solid ${T.borderStrong}`,
                                  borderRadius:R.md, boxShadow:T.shadowLg, padding:"9px 11px",
                                  pointerEvents:"none" }}>
                                  <div style={{ fontSize:12, fontWeight:700, color:T.text, marginBottom:5 }}>{r.name}</div>
                                  {[...(r._tasks
                                      ? [["From tasks", `${fmtD(r._s)} → ${fmtD(r._e)}`],
                                         ["Committed", `${fmtD(r._pa)} → ${fmtD(r._pb)}`],
                                         ["Slippage", slip > 0 ? `${slip} days late` : slip < 0 ? `${-slip} days early` : "on plan"],
                                         ["Tasks", `${r._roll.task_count}`
                                                 + (r._roll.milestone_count ? `, ${r._roll.milestone_count} milestone${r._roll.milestone_count===1?"":"s"}` : "")],
                                         ["Schedule updated", stale === null ? "—" : stale === 0 ? "today" : `${stale} day${stale===1?"":"s"} ago`]]
                                      : [["Planned", `${fmtD(r._s)} → ${fmtD(r._e)}`],
                                         ["Breakdown", "not started"]]),
                                    ["Stage", meta.label || r.workflow_stage],
                                    ["Progress", `${pct.toFixed(0)}%`],
                                    ["Approved", fmtM(r.bac)],
                                    ["Released", fmtM(r.amount_released)]].map(([k,v]) => (
                                    <div key={k} style={{ display:"flex", justifyContent:"space-between", gap:10,
                                      fontSize:11, marginTop:2 }}>
                                      <span style={{ color:T.muted }}>{k}</span>
                                      <span style={{ color:T.text, textAlign:"right" }}>{v}</span>
                                    </div>
                                  ))}
                                </div>, document.body)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                }); })()}
              </div>
            </div>
          </div>
        </div>
      )}

      </ChartCard>

      {/* ── Everything the chart cannot show ───────────────────────────────── */}
      {unscheduled.length > 0 && (
        <div style={{ marginTop:SP.lg, background:T.surface, border:`1px solid ${DATA.warning}3D`,
          borderRadius:R.lg, padding:SP.lg }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:SP.sm }}>
            <AlertTriangle size={15} color={T.textOf(DATA.warning)} />
            <span style={{ ...TYPE.label, color:T.textOf(DATA.warning) }}>
              Not on the timeline — {unscheduled.length} project{unscheduled.length === 1 ? "" : "s"}
            </span>
          </div>
          <div style={{ fontSize:12, color:T.muted, marginBottom:SP.md, lineHeight:1.6 }}>
            A bar needs both a planned start and a planned end. These are listed so the
            chart is not mistaken for the whole portfolio.
          </div>
          <div style={{ display:"grid", gap:6,
            gridTemplateColumns: isCompact ? "1fr" : "repeat(auto-fill, minmax(300px, 1fr))" }}>
            {unscheduled.map(r => (
              <button key={r.id} className="pmo-focusable pmo-btn" onClick={() => onSelectProject?.(r.id)}
                style={{ display:"flex", alignItems:"center", gap:8, padding:"7px 10px",
                  background:T.card2, border:`1px solid ${T.border}`, borderRadius:R.sm,
                  cursor:"pointer", textAlign:"left", width:"100%" }}>
                <span style={{ fontSize:9.5, color:T.dim, fontFamily:"monospace", flexShrink:0 }}>
                  {r.code && r.code !== "-" ? r.code : "—"}
                </span>
                <span style={{ fontSize:11.5, color:T.text, overflow:"hidden",
                  textOverflow:"ellipsis", whiteSpace:"nowrap", flex:1 }}>{r.name}</span>
                <span style={{ ...TYPE.caption, color:T.textOf(DATA.warning), flexShrink:0 }}>
                  {r.start_date ? "no end date" : "no dates"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
