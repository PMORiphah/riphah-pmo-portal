// ─────────────────────────────────────────────────────────────────────────────
//  Portfolio S-curve (Wave 3, "perf"). Lazy: recharts stays out of the entry.
//  The planned value of the executing projects accumulated over their planned
//  spans (PV = BAC × time elapsed, the same rule as project_metrics), the gold
//  status rule, and today's earned value (EV) and money released (AC) as dots.
//  A dashed amber run from EV back to the date the plan reached that value shows
//  how far behind (or ahead) the work is. Redraws when the page scrolls, like the
//  dashboard charts (and that also clears a tooltip stuck on touch screens).
// ─────────────────────────────────────────────────────────────────────────────
import { useState, useEffect, useMemo } from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ReferenceDot } from "recharts";
import { TYPE, FONT, DATA } from "./theme.js";
import { ChartTooltip } from "./charts.jsx";
import { todayRule } from "./dsCharts.jsx";
import { yAxisWidth } from "./ds.jsx";

function useRedrawOnScroll() {
  const [k, setK] = useState(0);
  useEffect(() => {
    const f = () => setK(x => x + 1);
    window.addEventListener("scroll", f, { passive: true, capture: true });
    return () => window.removeEventListener("scroll", f, { capture: true });
  }, []);
  return k;
}

const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const dShort = (t) => { const d = new Date(t); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const dLong = (t) => { const d = new Date(t); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };

export function SCurveChart({ T, data, statusT, statusLabel, bac, ev, ac, pv, esT, fmt, isMobile, height = 260 }) {
  const key = useRedrawOnScroll();
  const [lo, hi] = data.length ? [data[0].t, data[data.length - 1].t] : [0, 1];
  // One tick on the first of each month (every other month when narrow).
  const ticks = useMemo(() => {
    const out = []; const d = new Date(lo); d.setDate(1); d.setHours(0, 0, 0, 0);
    if (d.getTime() < lo) d.setMonth(d.getMonth() + 1);
    while (d.getTime() <= hi) { out.push(d.getTime()); d.setMonth(d.getMonth() + 1); }
    const step = isMobile ? Math.ceil(out.length / 4) : out.length > 10 ? 2 : 1;
    return out.filter((_, i) => i % step === 0);
  }, [lo, hi, isMobile]);
  const tickFmt = (t) => { const d = new Date(t); return d.getMonth() === 0 || t === ticks[0] ? `${MON[d.getMonth()]} ${String(d.getFullYear()).slice(2)}` : MON[d.getMonth()]; };
  // A round top and four even steps (250M, 500M … rather than 332.7M).
  const { top, yTicks } = useMemo(() => {
    const m = Math.max(bac || 0, ...data.map(r => Math.max(r.plan || 0, r.future || 0)), ev || 0, ac || 0, pv || 0, 1);
    const raw = m / 4, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(f => f * mag).find(x => x >= raw) || 10 * mag;
    const tp = step * Math.ceil(m * 1.02 / step);
    return { top: tp, yTicks: Array.from({ length: Math.round(tp / step) + 1 }, (_, i) => i * step) };
  }, [data, bac, ev, ac, pv]);
  // Axis labels: "0", "100M", "2.5M" (no "400.0M"), and an axis just wide enough for the longest one.
  const yFmt = (v) => !v ? "0" : Math.abs(v) >= 1e6 ? `${+(v / 1e6).toFixed(Math.round(v / 1e5) % 10 ? 1 : 0)}M` : `${+(v / 1e3).toFixed(0)}K`;
  const yW = yAxisWidth(yTicks, yFmt, { min: 30 });
  const gold = T.gold, evC = DATA.positive, acC = T.info;
  const behind = esT != null && statusT != null && esT < statusT - 864e5 / 2;
  const ahead = esT != null && statusT != null && esT > statusT + 864e5 / 2;
  const tip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const row = payload[0]?.payload || {};
    const v = row.plan ?? row.future;
    return <ChartTooltip T={T} active label={dLong(label)} fmt={fmt}
      payload={[{ name: row.t > statusT ? "Planned value (still to come)" : "Planned value", value: v, color: gold }]} />;
  };
  return (
    <ResponsiveContainer key={key} width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 24, right: isMobile ? 8 : 70, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="pmoSPlan" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={gold} stopOpacity={T.mode === "dark" ? 0.38 : 0.30} />
            <stop offset="100%" stopColor={gold} stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="pmoSFuture" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={gold} stopOpacity={0.12} />
            <stop offset="100%" stopColor={gold} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={T.border} vertical={false} />
        <XAxis dataKey="t" type="number" scale="time" domain={[lo, hi]} ticks={ticks} tickFormatter={tickFmt}
          tick={{ fontSize: 10.5, fontFamily: FONT.body, fill: T.dim }} tickLine={false} axisLine={{ stroke: T.border }} dy={4} />
        <YAxis tickFormatter={yFmt} tick={{ fontSize: 10.5, fontFamily: FONT.body, fill: T.dim }} tickLine={false} axisLine={false}
          width={yW} domain={[0, top]} ticks={yTicks} />
        <Tooltip cursor={{ stroke: T.borderStrong, strokeDasharray: "3 3" }} content={tip} />
        {bac > 0 && <ReferenceLine y={bac} stroke={T.borderStrong || T.border} strokeDasharray="2 4"
          label={isMobile ? undefined : { value: `BAC ${fmt(bac)}`, position: "right", fill: T.muted, fontSize: 10.5, fontFamily: FONT.body }} />}
        <Area type="monotone" dataKey="future" name="Planned (to come)" stroke={gold} strokeOpacity={0.55} strokeWidth={1.6}
          strokeDasharray="5 4" fill="url(#pmoSFuture)" dot={false} activeDot={false} connectNulls={false} animationDuration={1200} />
        <Area type="monotone" dataKey="plan" name="Planned value" stroke={gold} strokeWidth={2.4} fill="url(#pmoSPlan)"
          dot={false} activeDot={{ r: 4, fill: gold, stroke: T.surface, strokeWidth: 2 }} connectNulls={false} animationDuration={1100} />
        {statusT != null && todayRule(T, statusT, { label: statusLabel })}
        {(behind || ahead) && ev != null && (
          <ReferenceLine segment={[{ x: Math.min(esT, statusT), y: ev }, { x: Math.max(esT, statusT), y: ev }]}
            stroke={behind ? DATA.warning : DATA.positive} strokeWidth={2} strokeDasharray="3 3" ifOverflow="extendDomain" />
        )}
        {(behind || ahead) && ev != null && (
          <ReferenceDot x={esT} y={ev} r={3.5} fill={T.surface} stroke={behind ? DATA.warning : DATA.positive} strokeWidth={2} ifOverflow="extendDomain" />
        )}
        {/* Today's three values side by side on the status rule (AC left, EV centre as a ring, PV right), so dots a few
            pixels apart never hide one another. Same figures as before; only the drawing changed. */}
        {pv != null && statusT != null && <ReferenceDot x={statusT} y={pv} r={4.5}
          shape={(p) => <TodayDot {...p} dx={6} fill={gold} stroke={T.surface} />} />}
        {ac != null && statusT != null && <ReferenceDot x={statusT} y={ac} r={4.5}
          shape={(p) => <TodayDot {...p} dx={-6} fill={acC} stroke={T.surface} />} />}
        {ev != null && statusT != null && <ReferenceDot x={statusT} y={ev} r={4.5}
          shape={(p) => <TodayDot {...p} dx={0} fill={T.surface} stroke={evC} ring />} />}
      </AreaChart>
    </ResponsiveContainer>
  );
}
// A today dot nudged sideways by dx px, with a surface outline (or a ring for EV) so all three stay visible.
function TodayDot({ cx, cy, r = 4.5, dx = 0, fill, stroke, ring }) {
  if (cx == null || cy == null || !Number.isFinite(cx) || !Number.isFinite(cy)) return null;
  return ring
    ? <circle cx={cx + dx} cy={cy} r={r} fill={fill} stroke={stroke} strokeWidth={2.6} />
    : <circle cx={cx + dx} cy={cy} r={r} fill={fill} stroke={stroke} strokeWidth={2} />;
}
export { dShort, dLong };
