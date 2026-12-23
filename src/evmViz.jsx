// ─────────────────────────────────────────────────────────────────────────────
//  EVM visuals (Wave 3, "perf"): CPI/SPI gauge, budget waterfall, work-vs-time
//  bullet and a signed variance bar. Plain SVG/HTML, no recharts, so they can
//  sit in the entry chunk (the Performance hero and the project page).
//  They draw figures the pages already have; they never compute new money.
//  Motion is transform/opacity only and stops under prefers-reduced-motion.
// ─────────────────────────────────────────────────────────────────────────────
import { TYPE, R, FONT, DATA, STEP } from "./theme.js";
import { useHeroInk } from "./ds.jsx";

let cssDone = false;
function injectEvmCss() {
  if (cssDone || typeof document === "undefined") return;
  cssDone = true;
  const s = document.createElement("style");
  s.setAttribute("data-pmo-evm", "");
  s.textContent = `
  @keyframes evmNeedle { from { transform: rotate(0deg); } to { transform: rotate(var(--evm-a, 0deg)); } }
  @keyframes evmGrowY { from { transform: scaleY(0); } to { transform: scaleY(1); } }
  @keyframes evmGrowX { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  @keyframes evmFade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
  @keyframes evmBreathe { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
  .evm-needle { transform-box: view-box; animation: evmNeedle 1.3s cubic-bezier(.16,1,.3,1) both; }
  .evm-growy { transform-origin: center bottom; animation: evmGrowY .9s cubic-bezier(.16,1,.3,1) both; }
  .evm-growx { transform-origin: left center; animation: evmGrowX 1s cubic-bezier(.16,1,.3,1) both; }
  .evm-growx-r { transform-origin: right center; animation: evmGrowX 1s cubic-bezier(.16,1,.3,1) both; }
  .evm-fade { animation: evmFade .6s ease-out both; }
  .evm-breathe { animation: evmBreathe 3.6s ease-in-out infinite; }
  .evm-col { transition: transform .2s ease, opacity .2s ease; }
  .evm-col:hover { transform: translateY(-2px); }
  .evm-wf:hover .evm-col:not(:hover) { opacity: .62; }
  @media (prefers-reduced-motion: reduce) {
    .evm-needle, .evm-growy, .evm-growx, .evm-growx-r, .evm-fade, .evm-breathe { animation: none !important; }
    .evm-col, .evm-col:hover { transition: none; transform: none; }
  }`;
  document.head.appendChild(s);
}

const num = (v) => (v === null || v === undefined || v === "" || !isFinite(+v)) ? null : +v;
const track = (T, onDark) => onDark ? "rgba(255,255,255,0.12)" : (T.mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(16,42,71,0.08)");
/** The index colour the pages already use (>= 0.95 good, >= 0.85 watch, else bad). */
export const indexTone = (v) => v == null ? null : v >= 0.95 ? DATA.positive : v >= 0.85 ? DATA.warning : DATA.danger;

// ─── GAUGE ───────────────────────────────────────────────────────────────────
// A half-dial for CPI or SPI: 0.60 to 1.40 with the 1.00 tick at the top, the
// three bands of indexTone() and a needle that sweeps in once. The figure
// itself is printed by the card around it.
export function EvmGauge({ T, value, onDark: onDarkProp, width = 150, label }) {
  injectEvmCss();
  const heroInk = useHeroInk();
  const onDark = onDarkProp ?? (heroInk ? heroInk.onDark : false);
  const v = num(value);
  const LO = 0.6, HI = 1.4, W = 120, H = 66, cx = 60, cy = 60, r = 48;
  const ang = (x) => Math.PI - ((Math.max(LO, Math.min(HI, x)) - LO) / (HI - LO)) * Math.PI;
  const pt = (x, rr = r) => [cx + rr * Math.cos(ang(x)), cy - rr * Math.sin(ang(x))];
  const arc = (a, b, rr = r) => {
    const [x1, y1] = pt(a, rr), [x2, y2] = pt(b, rr);
    return `M${x1.toFixed(2)},${y1.toFixed(2)} A${rr},${rr} 0 0 1 ${x2.toFixed(2)},${y2.toFixed(2)}`;
  };
  const bands = [[LO, 0.85, DATA.danger], [0.85, 0.95, DATA.warning], [0.95, HI, DATA.positive]];
  const tone = indexTone(v);
  const deg = v == null ? 0 : ((Math.max(LO, Math.min(HI, v)) - LO) / (HI - LO)) * 180;
  const ink = onDark ? "rgba(255,255,255,0.86)" : T.text;
  const soft = onDark ? "rgba(255,255,255,0.55)" : T.muted;
  const [t1x, t1y] = pt(1, r + 7), [t2x, t2y] = pt(1, r - 9);
  return (
    <svg role="img" aria-label={label ? `${label} gauge: ${v == null ? "no figure yet" : v.toFixed(3)} (1.00 = on plan)` : undefined}
      viewBox={`0 0 ${W} ${H + 4}`} width="100%" style={{ display:"block", maxWidth:width, margin:"2px auto 0", overflow:"visible" }}>
      <path d={arc(LO, HI)} fill="none" stroke={track(T, onDark)} strokeWidth={9} strokeLinecap="round" />
      {bands.map(([a, b, c]) => (
        <path key={a} d={arc(a, b)} fill="none" stroke={c} strokeWidth={9} strokeLinecap="butt"
          opacity={v == null ? 0.18 : (tone === c ? 0.95 : 0.28)} />
      ))}
      <line x1={t1x} y1={t1y} x2={t2x} y2={t2y} stroke={soft} strokeWidth={1.2} />
      <text x={cx} y={cy - r - 10} textAnchor="middle" fontSize={8.5} fontFamily={FONT.body} fill={soft}>1.00</text>
      <text x={cx - r} y={H + 3} textAnchor="middle" fontSize={8} fontFamily={FONT.body} fill={soft}>0.6</text>
      <text x={cx + r} y={H + 3} textAnchor="middle" fontSize={8} fontFamily={FONT.body} fill={soft}>1.4</text>
      {v != null && (
        <g className="evm-needle" style={{ "--evm-a": `${deg}deg`, transformOrigin:`${cx}px ${cy}px`, transform:`rotate(${deg}deg)` }}>
          <line x1={cx} y1={cy} x2={cx - r + 6} y2={cy} stroke={ink} strokeWidth={2.4} strokeLinecap="round" />
          <circle cx={cx - r + 6} cy={cy} r={3.2} fill={tone} stroke={onDark ? "rgba(11,22,40,0.9)" : T.surface} strokeWidth={1.2} />
        </g>
      )}
      <circle cx={cx} cy={cy} r={5} fill={v == null ? soft : ink} />
      <circle cx={cx} cy={cy} r={2} fill={v == null ? "transparent" : tone} />
    </svg>
  );
}

// ─── SIGNED BAR ──────────────────────────────────────────────────────────────
// Diverging from a centre line: right/teal when the variance is in our favour,
// left/rose when it is not. `span` = the magnitude that fills one half.
export function SignedBar({ T, value, span, height = 6 }) {
  injectEvmCss();
  const v = num(value);
  if (v == null) return null;
  const d = Math.max(-1, Math.min(1, v / (span || Math.abs(v) || 1)));
  const c = v >= 0 ? DATA.positive : DATA.danger;
  return (
    <span aria-hidden="true" style={{ position:"relative", display:"block", height, borderRadius:R.pill, background:track(T) }}>
      <span style={{ position:"absolute", left:"50%", top:-3, bottom:-3, width:1, background:T.borderStrong || T.border }} />
      <span className={d >= 0 ? "evm-growx" : "evm-growx-r"} style={{ position:"absolute", top:0, bottom:0, borderRadius:R.pill, background:c,
        left: d >= 0 ? "50%" : `${50 + d * 50}%`, width:`${Math.abs(d) * 50}%` }} />
    </span>
  );
}

// ─── WORK AGAINST TIME ───────────────────────────────────────────────────────
// A bullet: the track is the planned span, the bar is the work done (% complete),
// the needle is the share of the planned time that has gone (time elapsed, as the
// EVM view computes it). Work short of the needle = behind (amber gap).
export function WorkTimeBullet({ T, pct, elapsed, compact = false }) {
  injectEvmCss();
  const w = num(pct), e = num(elapsed);
  if (w == null && e == null) return null;
  const wp = Math.max(0, Math.min(100, w || 0)), ep = e == null ? null : Math.max(0, Math.min(100, e * 100));
  const behind = ep != null && wp < ep - 0.5;
  return (
    <div>
      <div style={{ position:"relative", height: compact ? 14 : 18, borderRadius:R.pill, background:track(T), overflow:"visible" }}>
        {behind && <span style={{ position:"absolute", top:0, bottom:0, left:`${wp}%`, width:`${ep - wp}%`, borderRadius:R.pill,
          background:`repeating-linear-gradient(135deg, ${DATA.warning}55 0 4px, transparent 4px 8px)` }} />}
        <span className="evm-growx" style={{ position:"absolute", left:0, top:0, bottom:0, width:`${wp}%`, borderRadius:R.pill,
          background:`linear-gradient(90deg, ${T.info}, ${DATA.positive})` }} />
        {ep != null && (
          <span title={`Time elapsed ${ep.toFixed(1)}%`} style={{ position:"absolute", left:`${ep}%`, top:-4, bottom:-4, width:3, marginLeft:-1.5,
            borderRadius:2, background:T.gold, boxShadow:`0 0 0 2px ${T.surface}` }} />
        )}
      </div>
      <div style={{ display:"flex", justifyContent:"space-between", gap:8, marginTop:6, ...TYPE.caption, color:T.muted, fontVariantNumeric:"tabular-nums" }}>
        <span><b style={{ color:T.text }}>{w == null ? "—" : `${wp.toFixed(1)}%`}</b> work done</span>
        {ep != null && <span><b style={{ color:T.textOf ? T.textOf(T.gold) : T.gold }}>{ep.toFixed(1)}%</b> of the time gone</span>}
      </div>
    </div>
  );
}

// ─── BUDGET WATERFALL ────────────────────────────────────────────────────────
// SU requested → DF recommended → approved → released → paid, each a total bar,
// with the step between two totals floating at the levels it joins (budget
// reduction, not approved, yet to release, released but not yet paid). Every
// value is one of the project's own figures or the difference of two of them.
export function buildWaterfall({ su, df, bac, released, paid }) {
  const S = num(su) || 0, D = num(df) || 0, B = num(bac) || 0, Rl = num(released) || 0, P = num(paid) || 0;
  const totals = [];
  if (S > 0 && S !== D) totals.push({ key:"su", label:"SU requested", v:S });
  totals.push({ key:"df", label:"DF recommended", v:D });
  if (B > 0) totals.push({ key:"bac", label:"Approved", v:B });
  if (Rl > 0 || P > 0) totals.push({ key:"rel", label:"Released", v:Rl });
  if (P > 0) totals.push({ key:"paid", label:"Payments made", v:P });
  const stepName = (a, b, down) => ({
    "su>df": down ? "Budget reduction" : "Above SU request",
    "df>bac": down ? "Not approved" : "Above DF",
    "bac>rel": down ? "Yet to release" : "Released above approved",
    "df>rel": down ? "Not yet released" : "Released above DF",
    "rel>paid": down ? "Released, not yet paid" : "Paid above released",
  })[`${a}>${b}`] || (down ? "Less" : "More");
  const out = [];
  totals.forEach((t, i) => {
    if (i > 0) {
      const p = totals[i - 1];
      if (p.v !== t.v) {
        const down = t.v < p.v;
        out.push({ kind:"step", key:`${p.key}-${t.key}`, from:p.v, to:t.v, down, label:stepName(p.key, t.key, down), delta:t.v - p.v });
      }
    }
    out.push({ kind:"total", ...t });
  });
  return out;
}

export function BudgetWaterfall({ T, su, df, bac, released, paid, fmt, fmtFull, horizontal = false }) {
  injectEvmCss();
  const items = buildWaterfall({ su, df, bac, released, paid });
  const max = Math.max(1, ...items.map(x => x.kind === "total" ? x.v : Math.max(x.from, x.to)));
  if (!items.some(x => x.kind === "total" && x.v > 0)) return null;
  const neutral = T.mode === "dark" ? "rgba(255,255,255,0.40)" : "rgba(16,42,71,0.38)";
  const colour = { su: T.mode === "dark" ? "rgba(255,255,255,0.22)" : "rgba(16,42,71,0.20)", df:neutral, bac:STEP.approved, rel:STEP.released, paid:STEP.paid };
  const stepTone = (it) => it.key === "bac-rel" || it.key === "df-rel" ? DATA.warning : it.down ? (it.key === "rel-paid" ? DATA.warning : DATA.danger) : DATA.positive;
  const hatch = (c) => `repeating-linear-gradient(135deg, ${c}66 0 5px, ${c}26 5px 10px)`;
  const valueText = (it) => it.kind === "total" ? (it.v ? fmt(it.v) : "—") : `${it.delta > 0 ? "+" : "−"}${fmt(Math.abs(it.delta))}`;
  const titleText = (it) => it.kind === "total" ? `${it.label}: ${fmtFull(it.v)}` : `${it.label}: ${fmtFull(Math.abs(it.delta))}`;

  if (horizontal) {
    // Phones: one row per bar, all on the same scale, read top to bottom.
    return (
      <div className="evm-wf" role="list" style={{ display:"grid", gridTemplateColumns:"96px minmax(0,1fr) auto", gap:"7px 10px", alignItems:"center" }}>
        {items.map((it, i) => {
          const a = it.kind === "total" ? 0 : Math.min(it.from, it.to), b = it.kind === "total" ? it.v : Math.max(it.from, it.to);
          const c = it.kind === "total" ? colour[it.key] : stepTone(it);
          return [
            <span key={it.key + "l"} role="listitem" title={titleText(it)} style={{ ...TYPE.caption, lineHeight:1.25, color: it.kind === "total" ? T.text : T.muted,
              fontWeight: it.kind === "total" ? 600 : 500, fontStyle: it.kind === "total" ? "normal" : "italic" }}>{it.label}</span>,
            <span key={it.key + "b"} aria-hidden="true" style={{ position:"relative", height: it.kind === "total" ? 12 : 9, borderRadius:R.pill, background:track(T) }}>
              <span className="evm-growx" style={{ position:"absolute", top:0, bottom:0, left:`${a / max * 100}%`, width:`${Math.max(0.6, (b - a) / max * 100)}%`,
                borderRadius:R.pill, background: it.kind === "total" ? c : hatch(c), border: it.kind === "total" ? 0 : `1px solid ${c}88`,
                animationDelay:`${i * 80}ms`, transformOrigin: it.kind === "step" && it.down ? "right center" : "left center" }} />
            </span>,
            <span key={it.key + "v"} title={titleText(it)} style={{ ...TYPE.caption, fontWeight:700, textAlign:"right", minWidth:52, fontVariantNumeric:"tabular-nums",
              color: it.kind === "total" ? (it.v ? T.text : T.dim) : (T.textOf ? T.textOf(stepTone(it)) : stepTone(it)) }}>{valueText(it)}</span>,
          ];
        })}
      </div>
    );
  }

  // Desktop: columns on one baseline, totals solid, steps floating and hatched,
  // a dashed connector carrying each level to the next column.
  const H = 190;
  const y = (v) => H - (v / max) * H;
  return (
    <div className="evm-wf" style={{ position:"relative" }}>
      <div style={{ position:"relative", display:"grid", gridTemplateColumns:`repeat(${items.length}, minmax(0,1fr))`, gap:10, height:H + 26, paddingTop:26 }}>
        {/* faint gridlines at quarters of the largest figure */}
        {[0.25, 0.5, 0.75, 1].map(f => (
          <span key={f} aria-hidden="true" style={{ position:"absolute", left:0, right:0, top:26 + H - f * H, height:1, background:T.border, opacity:0.55 }} />
        ))}
        {items.map((it, i) => {
          const a = it.kind === "total" ? 0 : Math.min(it.from, it.to), b = it.kind === "total" ? it.v : Math.max(it.from, it.to);
          const c = it.kind === "total" ? colour[it.key] : stepTone(it);
          const top = y(b), h = Math.max(2, (b - a) / max * H);
          const level = it.kind === "total" ? it.v : it.to;   // carried to the next column
          return (
            <div key={it.key} className="evm-col" title={titleText(it)} style={{ position:"relative", height:H, minWidth:0 }}>
              <span className="evm-fade" style={{ position:"absolute", left:0, right:0, top: top - 20, textAlign:"center", ...TYPE.caption, fontWeight:700,
                fontVariantNumeric:"tabular-nums", whiteSpace:"nowrap", animationDelay:`${300 + i * 90}ms`,
                color: it.kind === "total" ? (it.v ? T.text : T.dim) : (T.textOf ? T.textOf(c) : c) }}>{valueText(it)}</span>
              <span className={it.kind === "total" ? "evm-growy" : "evm-fade"} style={{ position:"absolute", left:"12%", right:"12%", top, height:h,
                borderRadius:6, background: it.kind === "total" ? (it.key === "bac" ? `linear-gradient(180deg, ${T.gold}, ${T.goldDeep || T.gold})` : c) : hatch(c),
                border: it.kind === "total" ? 0 : `1px solid ${c}99`,
                boxShadow: it.kind === "total" && it.key === "bac" ? `0 6px 18px -8px ${T.gold}` : "none",
                animationDelay:`${i * 90}ms` }} />
              {i < items.length - 1 && (
                <span aria-hidden="true" style={{ position:"absolute", left:"88%", width:"calc(24% + 10px)", top:y(level), borderTop:`1px dashed ${T.borderStrong || T.border}` }} />
              )}
            </div>
          );
        })}
      </div>
      <div style={{ display:"grid", gridTemplateColumns:`repeat(${items.length}, minmax(0,1fr))`, gap:10, marginTop:8, borderTop:`1px solid ${T.border}`, paddingTop:8 }}>
        {items.map(it => (
          <span key={it.key} style={{ ...TYPE.caption, textAlign:"center", lineHeight:1.3, minWidth:0,
            color: it.kind === "total" ? T.text : T.muted, fontWeight: it.kind === "total" ? 600 : 500, fontStyle: it.kind === "total" ? "normal" : "italic" }}>{it.label}</span>
        ))}
      </div>
    </div>
  );
}

// ─── PAIRED BARS ─────────────────────────────────────────────────────────────
// Two or three figures on one scale, each a labelled hairline bar (EV against
// PV, AC against EV …). rows: [{ label, v, text, c }].
export function PairBars({ T, rows, onDark: onDarkProp, gap = 7, size = "sm" }) {
  injectEvmCss();
  const heroInk = useHeroInk();
  const onDark = onDarkProp ?? (heroInk ? heroInk.onDark : false);
  const list = (rows || []).filter(r => r && num(r.v) != null);
  if (!list.length) return null;
  const max = Math.max(1, ...list.map(r => Math.abs(+r.v)));
  const fg = onDark ? "rgba(255,255,255,0.92)" : T.text, soft = onDark ? "rgba(255,255,255,0.66)" : T.muted;
  const h = size === "md" ? 8 : 5;
  return (
    <div style={{ display:"grid", gap, marginTop:"auto" }}>
      {list.map((r, i) => (
        <div key={r.label} title={r.title}>
          <div style={{ display:"flex", justifyContent:"space-between", gap:8, fontSize: size === "md" ? 12 : 11, lineHeight:1.3, marginBottom:3, fontFamily:FONT.body }}>
            <span style={{ color:soft, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{r.label}</span>
            <span style={{ color:fg, fontWeight:700, fontVariantNumeric:"tabular-nums", whiteSpace:"nowrap" }}>{r.text}</span>
          </div>
          <div style={{ height:h, borderRadius:R.pill, background:track(T, onDark), overflow:"hidden" }}>
            <div className="evm-growx" style={{ height:"100%", width:`${Math.abs(+r.v) / max * 100}%`, borderRadius:R.pill, background:r.c, animationDelay:`${i * 110}ms` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── SCHEDULE BULLET ─────────────────────────────────────────────────────────
// The project's schedule on one dated axis: the planned span (track) with the
// work done laid over it (% complete of the planned span), the actual span
// under it, the part past the planned finish hatched amber, and a gold Today
// needle. Every mark is one of the project's own dates or its % complete.
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const ts = (d) => { if (!d) return null; const t = new Date(d).getTime(); return isFinite(t) ? t : null; };
export function ScheduleBullet({ T, start, end, actualStart, actualEnd, pct, closed = false, compact = false, now = Date.now() }) {
  injectEvmCss();
  const ps = ts(start), pe = ts(end), as = ts(actualStart), ae = ts(actualEnd);
  if (ps == null || pe == null || !(pe > ps)) return null;
  const lo = Math.min(...[ps, as].filter(x => x != null));
  const hi = Math.max(...[pe, ae, closed ? null : now].filter(x => x != null));
  const span = Math.max(1, hi - lo);
  const x = (v) => Math.max(0, Math.min(100, (v - lo) / span * 100));
  const w = (a, b) => Math.max(0.6, Math.min(100, (b - a) / span * 100));
  const actEnd = ae || (as != null ? Math.min(now, hi) : null);
  const slip = !closed && !ae && now > pe;
  const late = ae != null && ae > pe;
  const wp = pct == null ? null : Math.max(0, Math.min(100, +pct));
  const showToday = !closed && now >= lo && now <= hi;
  // Month ticks (first of each month), thinned to fit.
  const ticks = [];
  { const d = new Date(lo); d.setDate(1); d.setHours(0,0,0,0); if (d.getTime() < lo) d.setMonth(d.getMonth() + 1);
    while (d.getTime() <= hi) { ticks.push(d.getTime()); d.setMonth(d.getMonth() + 1); } }
  const maxTicks = compact ? 4 : 10, step = Math.max(1, Math.ceil(ticks.length / maxTicks));
  const shown = ticks.filter((_, i) => i % step === 0);
  const tickLab = (t) => { const d = new Date(t); return d.getMonth() === 0 || t === shown[0] ? `${MON[d.getMonth()]} ${String(d.getFullYear()).slice(2)}` : MON[d.getMonth()]; };
  const trackC = T.mode === "dark" ? "rgba(255,255,255,0.10)" : "rgba(16,42,71,0.10)";
  const labW = compact ? 0 : 64;
  const rowLab = { ...TYPE.caption, color:T.muted, fontWeight:600, width:labW, flexShrink:0 };
  const actC = late || slip ? DATA.warning : DATA.positive;
  return (
    <div data-schedule-bullet="" role="img"
      aria-label={`Schedule: planned ${new Date(ps).toDateString()} to ${new Date(pe).toDateString()}${wp != null ? `, ${wp.toFixed(1)}% done` : ""}${slip ? ", past the planned finish" : ""}`}>
      <div style={{ display:"flex", gap:10, alignItems:"stretch" }}>
        {!compact && (
          <div style={{ display:"flex", flexDirection:"column", justifyContent:"space-around", paddingTop:22, paddingBottom:20 }}>
            <span style={rowLab}>Planned</span>
            <span style={rowLab}>Actual</span>
          </div>
        )}
        <div style={{ position:"relative", flex:1, minWidth:0, height:compact ? 104 : 96, paddingTop:22 }}>
          {/* month gridlines */}
          {shown.map(t => (
            <span key={t} aria-hidden="true" style={{ position:"absolute", left:`${x(t)}%`, top:22, bottom:18, width:1, background:T.border, opacity:0.7 }} />
          ))}
          {/* planned span with the work done over it */}
          <div title="Planned span" style={{ position:"absolute", left:`${x(ps)}%`, width:`${w(ps, pe)}%`, top:compact ? 30 : 28, height:16, borderRadius:R.pill,
            background:trackC, border:`1px solid ${T.borderStrong || T.border}`, overflow:"hidden" }}>
            {wp != null && wp > 0 && (
              <div className="evm-growx" title={`Work done ${wp.toFixed(1)}%`} style={{ height:"100%", width:`${wp}%`, borderRadius:R.pill,
                background:`linear-gradient(90deg, ${T.goldDeep || T.gold}, ${T.gold})` }} />
            )}
          </div>
          {/* actual span */}
          {as != null && actEnd != null && (
            <div className="evm-growx" title={ae ? "Actual span" : "Actual, so far"} style={{ position:"absolute", left:`${x(as)}%`, width:`${w(as, Math.min(actEnd, slip ? pe : actEnd))}%`,
              top:compact ? 54 : 52, height:10, borderRadius: slip ? `${R.pill}px 0 0 ${R.pill}px` : R.pill, background:DATA.positive, opacity:0.9 }} />
          )}
          {(slip || late) && (
            <div className="evm-fade" title="Past the planned finish" style={{ position:"absolute", left:`${x(pe)}%`, width:`${w(pe, slip ? Math.min(now, hi) : ae)}%`,
              top:compact ? 54 : 52, height:10, borderRadius:`0 ${R.pill}px ${R.pill}px 0`,
              background:`repeating-linear-gradient(135deg, ${actC} 0 4px, ${actC}55 4px 8px)` }} />
          )}
          {/* planned finish marker */}
          <span aria-hidden="true" title="Planned finish" style={{ position:"absolute", left:`${x(pe)}%`, top:compact ? 24 : 22, height:compact ? 48 : 46, width:0,
            borderLeft:`1.5px dashed ${T.borderStrong || T.muted}`, marginLeft:-0.75 }} />
          {/* today */}
          {showToday && (
            <>
              <span aria-hidden="true" className="evm-breathe" style={{ position:"absolute", left:`${x(now)}%`, top:16, bottom:16, width:2, marginLeft:-1, borderRadius:1, background:T.gold,
                boxShadow:`0 0 0 2px ${T.surface}` }} />
              <span style={{ position:"absolute", left:`${x(now)}%`, top:0, transform:`translateX(${x(now) > 88 ? "-100%" : x(now) < 12 ? "0" : "-50%"})`,
                padding:"1px 8px", borderRadius:R.pill, background:T.gold, color:"#1A1300", fontSize:10.5, fontWeight:700, whiteSpace:"nowrap", fontFamily:FONT.body }}>Today</span>
            </>
          )}
          {/* axis */}
          <div aria-hidden="true" style={{ position:"absolute", left:0, right:0, bottom:0, height:16, borderTop:`1px solid ${T.border}` }}>
            {shown.map(t => (
              <span key={t} style={{ position:"absolute", left:`${x(t)}%`, top:2, transform: x(t) > 92 ? "translateX(-100%)" : "translateX(-50%)",
                fontSize:10.5, color:T.dim, fontFamily:FONT.body, whiteSpace:"nowrap" }}>{tickLab(t)}</span>
            ))}
          </div>
        </div>
      </div>
      <div style={{ display:"flex", gap:"6px 14px", flexWrap:"wrap", ...TYPE.caption, color:T.muted, marginTop:10, marginLeft: compact ? 0 : labW + 10 }}>
        <span style={{ display:"inline-flex", alignItems:"center", gap:5 }}><span style={{ width:14, height:7, borderRadius:3, background:trackC, border:`1px solid ${T.borderStrong || T.border}` }} />Planned</span>
        {wp != null && wp > 0 && <span style={{ display:"inline-flex", alignItems:"center", gap:5 }}><span style={{ width:14, height:7, borderRadius:3, background:T.gold }} />Work done {wp.toFixed(1)}%</span>}
        {as != null && <span style={{ display:"inline-flex", alignItems:"center", gap:5 }}><span style={{ width:14, height:7, borderRadius:3, background:DATA.positive }} />Actual</span>}
        {(slip || late) && <span style={{ display:"inline-flex", alignItems:"center", gap:5 }}><span style={{ width:14, height:7, borderRadius:3, background:`repeating-linear-gradient(135deg, ${actC} 0 3px, ${actC}55 3px 6px)` }} />Past the planned finish</span>}
        {showToday && <span style={{ display:"inline-flex", alignItems:"center", gap:5 }}><span style={{ width:2, height:11, background:T.gold }} />Today</span>}
      </div>
    </div>
  );
}
