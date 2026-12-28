import { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from "react";
import { createPortal } from "react-dom";
import { FileBarChart, Plus, ArrowLeft, Printer, Send, Mail, Users, RefreshCw, Trash2, CheckCircle2, AlertCircle, History, Eye } from "lucide-react";
import { TYPE, SP, R, BRAND, LT, STAGE_META, STEP } from "./theme.js";
import { Button, Modal, EmptyState } from "./ui.jsx";
import { loadReportRows, computeFigures, periodOf, prevYm, deltas, fmtM, fmtPKR, fmtPct, fmtDay, STAGE_NAME, CALC_VERSION } from "./reportCalc.js";
import { canEditPmo } from "./headView.js";
import { PageHero, GoldButton, KpiGrid, KCard, SectionHead, PhoneCards, NameCell, StageDots, MoneyBar, moneyLegend, LegendRow, goldText, hueText, tintBanner } from "./ds.jsx";
import { nameInitials } from "./nameInitials.js";
import { brandSerif } from "./brandSerif.js";
import { AI_ON } from "./aiFlags.js";
// Super AI (preview only): "Draft the summary" for the PMO note. Lazy, so production never loads it.
const DraftAI = AI_ON ? lazy(() => import("./ai/DraftAI.jsx")) : null;

/* ═══════════════════════════════════════════════════════════════════════════
   BOARD REPORTS (PMO, 8 Oct 2026)

   The PMO builds a month's report from live data (figures in reportCalc.js,
   all computed by code), checks it, then publishes it to the people they
   choose. Publishing freezes the figures; the next month compares with them.
   Recipients get a push and a pop-up at their next sign-in; Email report sends
   it to them when the PMO presses it. Earlier month-ends (Aug, Sep 2026) can be
   rebuilt from the Activity Log as baselines, marked "reconstructed".
   The report itself is an A4 document, always in the light palette, so it
   prints (Save as PDF) exactly as it looks.
   ═══════════════════════════════════════════════════════════════════════════ */

const FIRST_YM = "2026-08";              // nothing before 21 Aug 2026 can be rebuilt
const ymNow = () => { const d = new Date(Date.now() + 5 * 3600e3); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`; };
const monthsUpToNow = () => { const out = []; let ym = ymNow(); while (ym >= FIRST_YM) { out.push(ym); ym = prevYm(ym); } return out; };
const ymOf = (r) => String(r.period).slice(0, 7);

// Print: only the report shows, on A4.
function usePrintStyles() {
  useEffect(() => {
    if (document.getElementById("br-print-css")) return;
    const s = document.createElement("style");
    s.id = "br-print-css";
    s.textContent = `
@page { size: A4; margin: 11mm 10mm; }
@media print {
  html.br-printing body > *:not(.br-print-root) { display: none !important; }
  html.br-printing .br-print-root { position: static !important; inset: auto !important; overflow: visible !important; background: #fff !important; }
  html.br-printing .br-toolbar { display: none !important; }
  html.br-printing .br-scroll { overflow: visible !important; padding: 0 !important; background: #fff !important; height: auto !important; }
  html.br-printing .br-page { box-shadow: none !important; margin: 0 !important; width: auto !important; min-height: 0 !important; border: 0 !important; padding: 0 !important; break-after: page; }
  html.br-printing .br-page:last-child { break-after: auto; }
  html.br-printing .br-avoid { break-inside: avoid; }
  html.br-printing .br-fit { zoom: 1 !important; width: auto !important; }
  html.br-printing * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .br-reader { display: none !important; }
  .br-a4-print { display: block !important; }
}
/* Phones (wave 1): the A4 pages reflow to the screen at a readable size instead of being zoomed to ~0.45.
   Screen only and never while printing, so Save as PDF is still the A4 layout. */
@media screen {
  html:not(.br-printing) .br-a4-print { display: none; }
  html.br-printing .br-reader { display: none !important; }
  .br-rnav { scrollbar-width: none; -webkit-mask-image: linear-gradient(90deg, #000 0, #000 calc(100% - 28px), transparent); mask-image: linear-gradient(90deg, #000 0, #000 calc(100% - 28px), transparent); }
  .br-rnav::-webkit-scrollbar { display: none; }
  html:not(.br-printing) .br-reflow { zoom: 1.08; }
  html:not(.br-printing) .br-reflow .br-page { width: auto !important; min-height: 0 !important; margin: 0 10px 14px !important; padding: 20px 14px 16px !important; border-radius: 12px; overflow: hidden; }
  html:not(.br-printing) .br-reflow .br-cover { margin: -20px -14px 0 !important; padding: 20px 14px 16px !important; }
  html:not(.br-printing) .br-reflow .br-cover-rule { margin: 0 -14px 16px !important; }
  html:not(.br-printing) .br-reflow .br-g3 { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }
  html:not(.br-printing) .br-reflow .br-g3 [data-tile] > div:nth-child(2), html:not(.br-printing) .br-reflow .br-g3 > div > div:nth-child(2) { font-size: 18px !important; }
  html:not(.br-printing) .br-reflow .br-g2 { grid-template-columns: 1fr !important; }
  html:not(.br-printing) .br-reflow .br-stage { grid-template-columns: 96px 1fr 92px !important; }
  html:not(.br-printing) .br-reflow .br-foot { flex-wrap: wrap; gap: 2px 10px; }
  html:not(.br-printing) .br-reflow .br-sev { flex-wrap: wrap; }
  html:not(.br-printing) .br-reflow .br-sev > div { flex: 1 1 40% !important; }
  html:not(.br-printing) .br-reflow .br-tbl { overflow-x: auto; -webkit-overflow-scrolling: touch; margin: 0 -14px; padding: 0 14px; }
  html:not(.br-printing) .br-reflow .br-tbl-wide > table { min-width: 560px; }
  html:not(.br-printing) .br-reflow .br-legend { margin-left: 0 !important; flex-wrap: wrap; }
}`;
    document.head.appendChild(s);
  }, []);
}
const printReport = async () => {
  try { await document.fonts?.ready; } catch { /* print anyway */ }
  document.documentElement.classList.add("br-printing");
  const done = () => { document.documentElement.classList.remove("br-printing"); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  window.print();
  setTimeout(done, 1500);
};

/* ── The document (light palette, A4) ───────────────────────────────────────── */
const C = { ink:"#0D1929", body:"#33475B", muted:"#6B8299", line:"#DCE5EE", soft:"#F4F7FB", navy:"#185078", gold:"#D89840",
  teal:"#14907A", rose:"#C2364F", amber:"#B9771C", blue:"#2C6FB0" };
const F = "Inter, 'Segoe UI', Arial, sans-serif";

const Page = ({ children, n, total, title, period }) => (
  <section className="br-page" style={{ width:794, minHeight:1123, boxSizing:"border-box", background:"#fff", margin:"0 auto 24px",
    padding:"36px 44px 30px", boxShadow:"0 8px 30px rgba(0,0,0,.28)", display:"flex", flexDirection:"column", fontFamily:F, color:C.body }}>
    <div style={{ flex:1 }}>{children}</div>
    <div className="br-foot" style={{ marginTop:18, paddingTop:8, borderTop:`1px solid ${C.line}`, display:"flex", fontSize:9.5, color:C.muted }}>
      <span><span data-org>Riphah International University</span> · Project Management Office · {title}</span>
      <span style={{ marginLeft:"auto" }}>{period} · page {n} of {total}</span>
    </div>
  </section>
);
const H = ({ children, sub }) => (
  <div style={{ margin:"4px 0 12px", borderLeft:`4px solid ${C.gold}`, paddingLeft:12 }}>
    <div style={{ fontSize:17, fontWeight:700, color:C.ink }}>{children}</div>
    {sub && <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{sub}</div>}
  </div>
);
const Note = ({ children }) => <div style={{ fontSize:9.5, color:C.muted, lineHeight:1.5, marginTop:6 }}>{children}</div>;
const th = { textAlign:"left", fontSize:9.5, fontWeight:700, color:C.muted, textTransform:"uppercase", letterSpacing:.6, padding:"6px 8px", borderBottom:`2px solid ${C.line}` };
const td = { fontSize:11, padding:"6px 8px", borderBottom:`1px solid ${C.line}`, verticalAlign:"top", color:C.ink };
const num = { textAlign:"right", whiteSpace:"nowrap", fontVariantNumeric:"tabular-nums" };
// The wrapper only matters on phones (br-reflow): wide tables scroll inside the page there, never the page itself.
const Table = ({ head, rows, widths, wide }) => (
  <div className={wide || head.length >= 5 ? "br-tbl br-tbl-wide" : "br-tbl"}>
  <table style={{ width:"100%", borderCollapse:"collapse", tableLayout: widths ? "fixed" : "auto" }}>
    {widths && <colgroup>{widths.map((w, i) => <col key={i} style={{ width:w }} />)}</colgroup>}
    <thead><tr>{head.map((h, i) => <th key={i} style={{ ...th, ...(h.num ? { textAlign:"right" } : {}) }}>{h.label ?? h}</th>)}</tr></thead>
    <tbody>{rows}</tbody>
  </table>
  </div>
);
const Delta = ({ v, money, since }) => {
  if (v == null) return <span style={{ color:C.muted }}>no earlier report</span>;
  if (!v) return <span style={{ color:C.muted }}>no change since {since}</span>;
  const up = v > 0;
  return <span style={{ color: up ? C.teal : C.rose, fontWeight:600 }}>{up ? "+" : "−"}{money ? fmtM(Math.abs(v)) : Math.abs(v)} <span style={{ color:C.muted, fontWeight:400 }}>since {since}</span></span>;
};
const Tile = ({ label, value, sub, delta, hook }) => (
  <div className="br-avoid" data-tile={hook} style={{ border:`1px solid ${C.line}`, borderRadius:10, padding:"12px 14px", background:C.soft }}>
    <div style={{ fontSize:9.5, fontWeight:700, letterSpacing:.8, textTransform:"uppercase", color:C.muted }}>{label}</div>
    <div style={{ fontSize:22, fontWeight:700, color:C.ink, marginTop:4, fontVariantNumeric:"tabular-nums" }}>{value}</div>
    <div style={{ fontSize:10.5, color:C.body, marginTop:2 }}>{sub}</div>
    {delta && <div style={{ fontSize:10, marginTop:6 }}>{delta}</div>}
  </div>
);
const name = (p) => <>{p.code ? <span style={{ fontFamily:F, fontVariantNumeric:"tabular-nums", letterSpacing:.2, fontSize:9.5, color:C.muted }}>{p.code} </span> : null}{p.name}</>;


/* ── Report charts (Wave 3): drawn only from the figures frozen in rep.figures. Plain SVG in a palette
   (`pal`), so the A4 document prints them exactly and the phone reader draws the same charts in the
   portal's theme. Nothing here computes a new figure; it only draws the ones the report already holds. */
const DOC_PAL = { ink:C.ink, muted:C.muted, line:C.line, plan:C.navy, rel:C.gold, track:"#E4EBF2", appr:C.gold, relBar:C.teal, mark:"#FDF8EE" };
const MON3 = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const stageHue = (s) => STAGE_META[s]?.color || STAGE_META.closed.color;

/** Released by month: one bar for the plan (outline) and one for what was released (gold). Months without
    released figures yet show the plan only, faded. */
function MonthBars({ months, upTo, pal = DOC_PAL, h = 150, W = 700 }) {
  const L = W < 500 ? 34 : 44, B = 22, T0 = 16, n = Math.max(1, months.length);
  const max = Math.max(1, ...months.map(m => Math.max(m.plan || 0, m.released || 0)));
  const slot = (W - L - 6) / n, bw = Math.min(16, slot * 0.3);
  const y = (v) => T0 + (h - T0 - B) * (1 - v / max);
  const ticks = [0, .5, 1].map(t => t * max);
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${h}`} style={{ display:"block" }} role="img" aria-label="Planned and released, month by month">
      {ticks.map((t, i) => <g key={i}><line x1={L} x2={W - 6} y1={y(t)} y2={y(t)} stroke={pal.line} />
        <text x={L - 6} y={y(t) + 3} fontSize="9" textAnchor="end" fill={pal.muted}>{(t / 1e6).toFixed(0)}M</text></g>)}
      {months.map((m, i) => {
        const cx = L + slot * i + slot / 2, fut = m.released == null, cur = m.ym === upTo;
        return (
          <g key={m.ym} opacity={fut ? 0.55 : 1}>
            {cur && <rect x={cx - slot / 2 + 1} y={T0 - 12} width={slot - 2} height={h - T0 - B + 12} fill={pal.mark} rx="4" />}
            <rect x={cx - bw - 1} y={y(m.plan || 0)} width={bw} height={Math.max(0, h - B - y(m.plan || 0))} fill="none" stroke={pal.plan} strokeWidth="1.2" strokeDasharray="3 2" rx="1.5" />
            {!fut && <rect x={cx + 1} y={y(m.released || 0)} width={bw} height={Math.max(0, h - B - y(m.released || 0))} fill={pal.rel} rx="1.5" />}
            {!fut && m.released > 0 && (W >= 500 || cur) && <text x={cx + 1 + bw / 2} y={y(m.released) - 4} fontSize="8.5" textAnchor="middle" fill={pal.ink} fontWeight="600">{(m.released / 1e6).toFixed(1)}</text>}
            <text x={cx} y={h - 7} fontSize="9" textAnchor="middle" fill={cur ? pal.ink : pal.muted} fontWeight={cur ? 700 : 400}>{MON3[Number(m.ym.slice(5)) - 1]}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Stage mix: projects at each stage (counts from f.stages) as a ring, with the total in the centre. */
function StageRing({ stages, size = 132, pal = DOC_PAL, centre = "projects" }) {
  const total = stages.reduce((a, s) => a + (s.count || 0), 0);
  const r = size / 2 - 12, c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Stage mix of ${total} projects`} style={{ display:"block", flexShrink:0 }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={pal.track} strokeWidth="16" />
      {total > 0 && stages.filter(s => s.count > 0).map(s => {
        const len = (s.count / total) * c, off = acc; acc += len;
        return <circle key={s.stage} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={stageHue(s.stage)} strokeWidth="16"
          strokeDasharray={`${Math.max(0, len - 1.5)} ${c}`} strokeDashoffset={-off} transform={`rotate(-90 ${size / 2} ${size / 2})`} />;
      })}
      <text x={size / 2} y={size / 2 + 2} fontSize="24" fontWeight="700" textAnchor="middle" fill={pal.ink}>{total}</text>
      <text x={size / 2} y={size / 2 + 18} fontSize="9.5" textAnchor="middle" fill={pal.muted}>{centre}</text>
    </svg>
  );
}
const biggestStage = (stages) => stages.reduce((b, s) => (s.count > (b?.count || 0) ? s : b), null);

/** Approved and released against DF Recommended, one hairline per campus (A4 table cell). */
const DocBar = ({ df, bac, rel, w = 56 }) => {
  const pct = (x) => df > 0 ? Math.max(0, Math.min(100, (x / df) * 100)) : 0;
  return (
    <span aria-hidden="true" style={{ position:"relative", display:"inline-block", width:w, height:6, borderRadius:3, background:DOC_PAL.track, overflow:"hidden", verticalAlign:"middle" }}>
      <span style={{ position:"absolute", left:0, top:0, bottom:0, width:`${pct(bac)}%`, background:C.gold, opacity:.8 }} />
      <span style={{ position:"absolute", left:0, top:0, bottom:0, width:`${pct(rel)}%`, background:C.teal }} />
    </span>
  );
};
/** Stage as a coloured square and label in the A4 document (always the light palette). */
const DocStage = ({ stage }) => {
  const c = stageHue(stage);
  return <span style={{ display:"inline-flex", alignItems:"baseline", gap:5, color:LT.textOf(c), fontSize:10.5, fontWeight:600, lineHeight:1.35 }}>
    <span aria-hidden="true" style={{ width:7, height:7, borderRadius:2, background:c, flexShrink:0, transform:"translateY(-1px)" }} />{STAGE_NAME[stage] || stage}</span>;
};

/* The two lists on page 1, shared by the A4 document and the phone reader (same wording, same figures). */
function ThisMonthItems({ f, thisMonth }) {
  return <>
    <li><b>{f.moved_to_approved.length}</b> project{f.moved_to_approved.length === 1 ? "" : "s"} moved to Approved in the portal{f.moved_to_approved.length ? <>, approved budget PKR {fmtM(f.moved_to_approved.reduce((s, p) => s + p.bac, 0))}</> : null}.</li>
    {f.month ? <>
      <li>PKR <b>{fmtM(f.month.released)}</b> released on {f.month.released_count} project{f.month.released_count === 1 ? "" : "s"}, as recorded in the portal during the month{f.month.backdated ? <> (PKR {fmtM(f.month.backdated)} of it carries an earlier release date)</> : null}.</li>
      {f.month.corrections_list.length > 0 && <li>Corrections lowered released figures by PKR {fmtM(-f.month.corrections)} on {f.month.corrections_list.length} project{f.month.corrections_list.length === 1 ? "" : "s"}: {f.month.corrections_list.map((p, i) => <span key={p.id}>{i ? "; " : ""}{p.name} (−{fmtPKR(-p.change)})</span>)}.</li>}
    </> : <li>PKR <b>{fmtM(thisMonth?.released || 0)}</b> released on {thisMonth?.released_count || 0} project{thisMonth?.released_count === 1 ? "" : "s"} (by budget release date).</li>}
    <li>{f.pdds.received} PDD{f.pdds.received === 1 ? "" : "s"} received by the PMO on E-PDD; {f.pdds.pmo_approved} approved by the PMO and {f.pdds.sent_back} sent back for changes (document stage; a project is sanctioned only after DF → ED → MT).</li>
  </>;
}
function AttentionItems({ att }) {
  return <>
    {att.approved_nothing_released.length > 0 && <li>Approved, nothing released yet: {att.approved_nothing_released.map((p, i) => <span key={p.id}>{i ? "; " : ""}<b>{p.name}</b> (PKR {fmtPKR(p.bac)})</span>)}.</li>}
    {att.released_before_approval.length > 0 && <li>Released before approval: {att.released_before_approval.map((p, i) => <span key={p.id}>{i ? "; " : ""}<b>{p.name}</b>, {STAGE_NAME[p.stage]}, PKR {fmtPKR(p.released)}</span>)}.</li>}
    {att.without_pm.length > 0 && <li>{att.without_pm.length} project{att.without_pm.length === 1 ? "" : "s"} without a project manager{att.without_pm.some(p => p.stage === "approved") ? `, ${att.without_pm.filter(p => p.stage === "approved").length} of them approved` : ""}.</li>}
    {!att.approved_nothing_released.length && !att.released_before_approval.length && !att.without_pm.length && <li>Nothing outstanding.</li>}
  </>;
}
const planNote = (f, h) => Math.abs(h.df_total - f.funding.plan_total) < 50000 ? "it matches DF Recommended."
  : `DF Recommended is PKR ${fmtM(Math.abs(h.df_total - f.funding.plan_total))} ${h.df_total > f.funding.plan_total ? "above" : "below"} it.`;

function CumulativeChart({ months, upTo, pal = DOC_PAL, label = "Planned against released, cumulative", W = 700, Hh = 190 }) {
  const L = W < 500 ? 38 : 54, B = 26, T0 = 10;
  const max = Math.max(1, ...months.map(m => Math.max(m.plan_cum, m.released_cum || 0)));
  const x = (i) => L + i * ((W - L - 10) / (months.length - 1));
  const y = (v) => T0 + (Hh - T0 - B) * (1 - v / max);
  const line = (key) => months.map((m, i) => m[key] == null ? null : `${x(i)},${y(m[key])}`).filter(Boolean).join(" ");
  const ticks = [0, .25, .5, .75, 1].map(t => t * max);
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${Hh}`} style={{ display:"block" }} role="img" aria-label={label}>
      {ticks.map((t, i) => <g key={i}><line x1={L} x2={W - 10} y1={y(t)} y2={y(t)} stroke={pal.line} /><text x={L - 6} y={y(t) + 3} fontSize="9" textAnchor="end" fill={pal.muted}>{(t / 1e6).toFixed(0)}M</text></g>)}
      {months.map((m, i) => <text key={m.ym} x={x(i)} y={Hh - 8} fontSize="9" textAnchor="middle" fill={m.ym === upTo ? pal.ink : pal.muted} fontWeight={m.ym === upTo ? 700 : 400}>{["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][Number(m.ym.slice(5)) - 1]}</text>)}
      <polyline points={line("plan_cum")} fill="none" stroke={pal.plan} strokeWidth="2" strokeDasharray="5 4" />
      <polyline points={line("released_cum")} fill="none" stroke={pal.rel} strokeWidth="3" />
      {months.map((m, i) => m.released_cum == null ? null : <circle key={i} cx={x(i)} cy={y(m.released_cum)} r="3" fill={pal.rel} />)}
    </svg>
  );
}

export function ReportDocument({ rep }) {
  const f = rep.figures, h = f.headline;
  const cmp = f.compare || null;                 // frozen with the report (the same for every reader)
  const d = deltas(f, cmp);
  const since = cmp?.period ? cmp.period.split(" ")[0] : "";
  const title = rep.kind === "reconstructed" ? "Baseline (reconstructed)" : "Monthly Board Report";
  const asAtText = f.month_in_progress ? `as at ${fmtDay(f.as_at)} (month in progress)` : `as at the end of ${f.period} (${fmtDay(new Date(new Date(f.as_at).getTime() - 1).toISOString())})`;
  const thisMonth = f.funding.months.find(m => m.ym === f.ym);
  const total = 6;
  const pg = (n, kids) => <Page n={n} total={total} title={title} period={f.period}>{kids}</Page>;
  const maxStageDf = Math.max(1, ...f.stages.map(s => s.df));
  const att = f.attention;

  return (
    <div>
      {pg(1, <>
        <div data-tour="report-head" className="br-cover" style={{ background:C.navy, color:"#fff", margin:"-36px -44px 0", padding:"26px 44px 22px", position:"relative", overflow:"hidden", isolation:"isolate" }}>
          {/* Cover mark (PMO, 27 Oct 2026): the portal's double-arch signature, drawn as vectors so it stays sharp in
              the PDF, with a faint gold arc behind it. Decorative only. */}
          <svg aria-hidden="true" viewBox="0 0 230 140" preserveAspectRatio="xMaxYMax meet"
            style={{ position:"absolute", right:0, bottom:0, height:"100%", width:"auto", pointerEvents:"none", zIndex:-1 }}>
            <circle cx="214" cy="150" r="128" fill="none" stroke={C.gold} strokeOpacity=".38" strokeWidth="1.4" />
            <circle cx="214" cy="150" r="100" fill="none" stroke={C.gold} strokeOpacity=".22" strokeWidth="1.2" />
            <circle cx="214" cy="150" r="72" fill="none" stroke={C.gold} strokeOpacity=".12" strokeWidth="1" />
            <path d="M230 140 L230 70 Q230 30 195 22 Q199 40 184 54 Q202 60 202 82 L202 140 Z" fill="#fff" fillOpacity=".13" />
            <path d="M230 140 L230 85 Q230 55 205 50 Q207 64 196 74 Q209 78 209 94 L209 140 Z" fill="#fff" fillOpacity=".2" />
          </svg>
          <div style={{ fontSize:9.5, letterSpacing:3, opacity:.6, textTransform:"uppercase" }}><span data-org>Riphah International University</span> · Project Management Office</div>
          <div style={{ fontSize:26, fontWeight:700, marginTop:8 }}>{title}</div>
          <div style={{ fontSize:15, marginTop:2, color:"#F3C877", fontWeight:600 }}>{f.period}</div>
          <div style={{ fontSize:10.5, opacity:.75, marginTop:8 }}>FY 2026-27 capital projects (CAPEX) · DF Recommended basis · figures {asAtText}</div>
        </div>
        <div className="br-cover-rule" style={{ height:4, background:C.gold, margin:"0 -44px 22px" }} />
        <H sub="The five figures the Board follows each month">Executive summary</H>
        <div data-tour="report-summary" className="br-g3" style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10 }}>
          <Tile hook="capex" label="Total CAPEX portfolio" value={`PKR ${fmtM(h.df_total)}`} sub={`${h.capex_count} projects · DF Recommended`} delta={<Delta v={d?.df_total} money since={since} />} />
          <Tile hook="approved" label="Approved" value={`PKR ${fmtM(h.approved_bac)}`} sub={`${h.approved_count} projects · ${h.approved_in_execution} in execution, ${h.approved_closed} closed`} delta={<Delta v={d?.approved_bac} money since={since} />} />
          <Tile hook="released" label="Released" value={`PKR ${fmtM(h.released_total)}`} sub={`${fmtPct(h.released_pct_of_df)} of DF Recommended · ${h.released_projects} projects`} delta={<Delta v={d?.released_total} money since={since} />} />
          <Tile label="Approved, not yet released" value={`PKR ${fmtM(h.approved_not_released)}`} sub="approved budget less released, on approved projects" delta={<Delta v={d?.approved_not_released} money since={since} />} />
          <Tile label="Of which PMDC" value={`PKR ${fmtM(h.pmdc_df)}`} sub={`${h.pmdc_count} projects · inside CAPEX, shown separately`} />
          <Tile label="Investment (outside CAPEX)" value={`PKR ${fmtM(h.investment_df)}`} sub={`${h.investment_count} projects · PKR ${fmtM(h.investment_released)} released`} />
        </div>
        {rep.note && rep.note.trim() && (
          <div className="br-avoid" style={{ marginTop:16, borderLeft:`4px solid ${C.gold}`, background:"#FDF8EE", padding:"10px 14px", fontSize:11.5, lineHeight:1.6, whiteSpace:"pre-wrap", color:C.ink }}>
            {rep.note.trim()}<div style={{ fontSize:9.5, color:C.muted, marginTop:4 }}>— Project Management Office</div>
          </div>
        )}
        <div style={{ marginTop:18 }}><H sub="Worked out from the figures; nothing here is typed by hand">This month</H></div>
        <ul style={{ margin:"0 0 0 18px", padding:0, fontSize:11.5, lineHeight:1.75, color:C.ink }}>
          <ThisMonthItems f={f} thisMonth={thisMonth} />
        </ul>
        <div data-tour="report-attention-head" style={{ marginTop:18 }}><H sub="Listed so they can be followed up">Needs attention</H></div>
        <ul data-tour="report-attention" style={{ margin:"0 0 0 18px", padding:0, fontSize:11.5, lineHeight:1.75, color:C.ink }}>
          <AttentionItems att={att} />
        </ul>
      </>)}

      {pg(2, <>
        <H sub="CAPEX projects at each stage at the end of the period; DF Recommended in PKR">Approval pipeline</H>
        <div className="br-avoid">
          {f.stages.map(s => (
            <div key={s.stage} className="br-stage" style={{ display:"grid", gridTemplateColumns:"170px 1fr 120px", alignItems:"center", gap:10, padding:"5px 0", fontSize:11.5 }}>
              <div style={{ color:C.ink, fontWeight:600 }}>{s.label}</div>
              <div style={{ height:14, background:C.soft, borderRadius:7, overflow:"hidden" }}>
                <div style={{ width:`${(s.df / maxStageDf) * 100}%`, height:"100%", background: stageHue(s.stage) }} />
              </div>
              <div style={{ ...num }}><b>{s.count}</b> · {fmtM(s.df)}</div>
            </div>
          ))}
        </div>
        {(() => { const big = biggestStage(f.stages); const tot = f.stages.reduce((a, s) => a + s.count, 0); return tot > 0 && (
          <div className="br-avoid" data-chart="stage-mix" style={{ display:"flex", alignItems:"center", gap:22, marginTop:14, padding:"12px 16px", border:`1px solid ${C.line}`, borderRadius:10 }}>
            <StageRing stages={f.stages} size={124} />
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:12.5, fontWeight:700, color:C.ink }}>Stage mix</div>
              <div style={{ fontSize:10.5, color:C.muted, margin:"2px 0 8px" }}>{big ? `${big.label} is the largest group: ${big.count} of ${tot} projects.` : ""}</div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"4px 18px" }}>
                {f.stages.map(s => <div key={s.stage} style={{ display:"flex", alignItems:"center", gap:7, fontSize:10.5, color:C.body }}>
                  <span style={{ width:9, height:9, borderRadius:3, background:stageHue(s.stage), flexShrink:0 }} />
                  <span style={{ flex:1, minWidth:0 }}>{s.label}</span><b style={{ color:C.ink, fontVariantNumeric:"tabular-nums" }}>{s.count}</b>
                  <span style={{ color:C.muted, width:34, textAlign:"right", fontVariantNumeric:"tabular-nums" }}>{Math.round((s.count / tot) * 100)}%</span></div>)}
              </div>
            </div>
          </div>
        ); })()}
        {cmp?.stages && (
          <Note>Since {since}: {f.stages.map(s => { const p = cmp.stages.find(x => x.stage === s.stage)?.count || 0; return s.count - p ? `${s.label} ${s.count - p > 0 ? "+" : "−"}${Math.abs(s.count - p)}` : null; }).filter(Boolean).join(" · ") || "no change"}.</Note>
        )}
        <div style={{ marginTop:20 }}><H sub="Approved or Closed at the end of the month but not at its start; the portal stage date, which is not the MT sanction date">Moved to Approved this month ({f.moved_to_approved.length})</H></div>
        {f.moved_to_approved.length ? (
          <Table head={["Project", "Campus", { label:"Approved (PKR)", num:true }, { label:"Released (PKR)", num:true }]} widths={["52%", "16%", "16%", "16%"]} wide
            rows={f.moved_to_approved.map(p => <tr key={p.id}><td style={td}>{name(p)}</td><td style={td}>{p.campus}</td><td style={{ ...td, ...num }}>{fmtPKR(p.bac)}</td><td style={{ ...td, ...num }}>{fmtPKR(p.released)}</td></tr>)} />
        ) : <div style={{ fontSize:11.5 }}>None.</div>}
      </>)}

      {pg(3, <>
        <H sub="Cumulative; released by each project's budget release date">Funding: planned against released</H>
        <CumulativeChart months={f.funding.months} upTo={f.ym} />
        <div className="br-legend" style={{ display:"flex", gap:16, fontSize:10, color:C.muted, margin:"2px 0 10px 54px" }}>
          <span><span style={{ display:"inline-block", width:18, borderTop:`2px dashed ${C.navy}`, verticalAlign:"middle" }} /> Planned (cash-flow plan)</span>
          <span><span style={{ display:"inline-block", width:18, borderTop:`3px solid ${C.gold}`, verticalAlign:"middle" }} /> Released</span>
        </div>
        <div className="br-avoid" data-chart="release-by-month" style={{ margin:"4px 0 12px" }}>
          <div style={{ fontSize:11.5, fontWeight:700, color:C.ink, margin:"0 0 2px" }}>Month by month <span style={{ fontWeight:400, color:C.muted, fontSize:10 }}>· planned (dashed) and released (gold), PKR millions</span></div>
          <MonthBars months={f.funding.months} upTo={f.ym} h={140} />
        </div>
        <Table head={["Month", { label:"Planned", num:true }, { label:"Released", num:true }, { label:"Projects", num:true }, { label:"Planned to date", num:true }, { label:"Released to date", num:true }]}
          rows={f.funding.months.map(m => <tr key={m.ym} style={m.ym === f.ym ? { background:"#FDF8EE" } : null}>
            <td style={td}>{periodOf(m.ym).short}</td><td style={{ ...td, ...num }}>{fmtM(m.plan)}</td>
            <td style={{ ...td, ...num }}>{m.released == null ? "—" : fmtM(m.released)}</td><td style={{ ...td, ...num }}>{m.released == null ? "" : m.released_count}</td>
            <td style={{ ...td, ...num }}>{fmtM(m.plan_cum)}</td><td style={{ ...td, ...num }}>{m.released_cum == null ? "—" : fmtM(m.released_cum)}</td></tr>)} />
        <Note>
          The cash-flow plan (PKR {fmtM(f.funding.plan_total)} on current projects, CAPEX including PMDC) has not been revised since it was loaded; {planNote(f, h)}
          {f.funding.plan_on_deleted ? ` A further PKR ${fmtM(f.funding.plan_on_deleted)} is planned on a project that no longer exists.` : ""}
          {" "}This chart places each project's released amount in the month of its budget release date (one date per project, so a later top-up counts in the month of the first release); "released this month" on page 1 is what was recorded in the portal during the month.
          {f.funding.released_undated ? ` ${f.funding.released_undated} released project(s) have no release date and are not in the monthly figures.` : ""}
          {" "}Released means disbursed to the project, not spent.
        </Note>
      </>)}

      {pg(4, <>
        <H sub="CAPEX; approved = stage Approved or Closed · bars: approved (gold) and released (teal) against DF Recommended">Where the portfolio sits</H>
        <Table head={["Campus / site", { label:"Projects", num:true }, { label:"DF Rec.", num:true }, { label:"Approved", num:true }, { label:"Released", num:true }, { label:"Released %", num:true }]}
          rows={f.breakdown.campus.map(g => <tr key={g.key}><td style={td}>{g.label}</td><td style={{ ...td, ...num }}>{g.count}</td><td style={{ ...td, ...num }}>{fmtM(g.df)}</td>
            <td style={{ ...td, ...num }}>{fmtM(g.bac)}</td><td style={{ ...td, ...num }}>{fmtM(g.released)}</td><td style={{ ...td, ...num }}><DocBar df={g.df} bac={g.bac} rel={g.released} /> <span style={{ display:"inline-block", minWidth:30 }}>{g.df ? fmtPct(g.released / g.df, 0) : "—"}</span></td></tr>)} />
        <div className="br-g2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginTop:14, alignItems:"start" }}>
          {[["Organisation", f.breakdown.organisation], ["Segment", f.breakdown.segment]].map(([l, list]) => (
            <Table key={l} head={[l, { label:"Projects", num:true }, { label:"DF Rec.", num:true }, { label:"Released", num:true }]} widths={["37%", "21%", "21%", "21%"]}
              rows={list.map(g => <tr key={g.key}><td style={td}>{g.label}</td><td style={{ ...td, ...num }}>{g.count}</td><td style={{ ...td, ...num }}>{fmtM(g.df)}</td><td style={{ ...td, ...num }}>{fmtM(g.released)}</td></tr>)} />
          ))}
        </div>
        <div style={{ marginTop:16 }}><H>Ten largest CAPEX projects</H></div>
        <Table head={["Project", "Campus", "Stage", { label:"DF Rec.", num:true }, { label:"Approved", num:true }, { label:"Released", num:true }]} widths={["40%", "13%", "17%", "10%", "10%", "10%"]}
          rows={f.top.map(p => <tr key={p.id}><td style={td}>{name(p)}</td><td style={td}>{p.campus}</td><td style={td}><DocStage stage={p.stage} /></td>
            <td style={{ ...td, ...num }}>{fmtM(p.df)}</td><td style={{ ...td, ...num }}>{fmtM(p.bac)}</td><td style={{ ...td, ...num }}>{fmtM(p.released)}</td></tr>)} />
      </>)}

      {pg(5, <>
        <H sub={`Open risks from the Risk Register, as at ${fmtDay(f.built_at)}; register last reviewed ${f.risks.last_reviewed ? fmtDay(f.risks.last_reviewed) : "—"}`}>Risks</H>
        <div className="br-sev" style={{ display:"flex", gap:10, marginBottom:10 }}>
          {[["Critical", "critical", C.rose], ["High", "high", C.amber], ["Medium", "medium", C.blue], ["Low", "low", C.teal]].map(([l, k, c]) => (
            <div key={k} style={{ flex:1, border:`1px solid ${C.line}`, borderTop:`3px solid ${c}`, borderRadius:8, padding:"8px 12px" }}>
              <div style={{ fontSize:9.5, color:C.muted, textTransform:"uppercase", letterSpacing:.6, fontWeight:700 }}>{l}</div>
              <div style={{ fontSize:20, fontWeight:700, color:C.ink }}>{f.risks.by_severity[k] || 0}</div>
            </div>
          ))}
        </div>
        <Table head={["Project", "Risk", "Severity", "Owner"]} widths={["30%", "44%", "12%", "14%"]}
          rows={f.risks.top.map((r, i) => <tr key={i}><td style={td}>{r.code ? <span style={{ fontFamily:F, fontVariantNumeric:"tabular-nums", letterSpacing:.2, fontSize:9.5, color:C.muted }}>{r.code} </span> : null}{r.project}</td>
            <td style={td}>{r.title}{r.mitigation ? <div style={{ fontSize:9.5, color:C.muted, marginTop:2 }}>Mitigation: {r.mitigation}</div> : null}</td>
            <td style={{ ...td, textTransform:"capitalize" }}>{r.severity}</td><td style={td}>{r.owner || "—"}</td></tr>)} />
        <div className="br-g2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginTop:18 }}>
          <div className="br-avoid">
            <H sub="Finance's pending payments from FY 2025-26; not part of FY 2026-27 CAPEX">Carry forward</H>
            <div style={{ fontSize:20, fontWeight:700, color:C.ink }}>PKR {fmtM(f.carry.amount)} <span style={{ fontSize:11, fontWeight:400, color:C.muted }}>on {f.carry.count} lines</span></div>
            <Table head={["Status", { label:"Lines", num:true }, { label:"PKR", num:true }]}
              rows={f.carry.by_status.map(s => <tr key={s.status}><td style={td}>{s.status}</td><td style={{ ...td, ...num }}>{s.count}</td><td style={{ ...td, ...num }}>{fmtM(s.amount)}</td></tr>)} />
            {f.carry.credits > 0 && <Note>Includes {f.carry.credits} credit line{f.carry.credits === 1 ? "" : "s"} (negative amounts) as given by Finance.</Note>}
          </div>
          <div className="br-avoid">
            <H sub="Projects from earlier fiscal years still open">Past projects</H>
            <div style={{ fontSize:20, fontWeight:700, color:C.ink }}>{f.past.open} <span style={{ fontSize:11, fontWeight:400, color:C.muted }}>projects still open</span></div>
            <Table head={["", { label:"PKR", num:true }]} rows={<>
              <tr><td style={td}>Approved</td><td style={{ ...td, ...num }}>{fmtM(f.past.approved)}</td></tr>
              <tr><td style={td}>Released</td><td style={{ ...td, ...num }}>{fmtM(f.past.released)} ({fmtPct(f.past.released_pct, 0)})</td></tr>
              <tr><td style={td}>Marked "No progress"</td><td style={{ ...td, ...num }}>{f.past.no_progress} projects</td></tr>
              <tr><td style={td}>Open since release: under 6 months / 6–12 / over a year</td><td style={{ ...td, ...num }}>{f.past.ages.under6} / {f.past.ages["6to12"]} / {f.past.ages.over12}</td></tr>
            </>} />
          </div>
        </div>
      </>)}

      {pg(6, <>
        <H sub="Every CAPEX project at the end of the period, by campus">Appendix: project register</H>
        <Table head={["Project", "Campus", "Stage", "PM", { label:"DF Rec.", num:true }, { label:"Approved", num:true }, { label:"Released", num:true }]} widths={["34%", "11%", "14%", "14%", "9%", "9%", "9%"]}
          rows={f.register.map(p => <tr key={p.id}><td style={{ ...td, fontSize:9.5, padding:"4px 6px" }}>{name(p)}</td><td style={{ ...td, fontSize:9.5, padding:"4px 6px" }}>{p.campus}</td>
            <td style={{ ...td, fontSize:9.5, padding:"4px 6px" }}>{STAGE_NAME[p.stage] || p.stage}</td><td style={{ ...td, fontSize:9.5, padding:"4px 6px" }}>{p.pm || "Not assigned"}</td>
            <td style={{ ...td, ...num, fontSize:9.5, padding:"4px 6px" }}>{fmtM(p.df, 2)}</td><td style={{ ...td, ...num, fontSize:9.5, padding:"4px 6px" }}>{p.bac ? fmtM(p.bac, 2) : "—"}</td>
            <td style={{ ...td, ...num, fontSize:9.5, padding:"4px 6px" }}>{p.released ? fmtM(p.released, 2) : "—"}</td></tr>)} />
        <div className="br-avoid" style={{ marginTop:18 }}>
          <H>Definitions and what this report does not cover</H>
          <ul style={{ margin:"0 0 0 16px", padding:0, fontSize:10, lineHeight:1.65, color:C.body }}>
            <li><b>Approved</b> = stage Approved or Closed in the portal (after DF → ED → MT). A PDD approved on E-PDD is not an approved project.</li>
            <li><b>DF Recommended</b> is the base for the CAPEX total. <b>PMDC</b> projects are inside CAPEX and shown separately. <b>Investment</b> projects and <b>carry forward</b> are outside CAPEX.</li>
            <li><b>Released</b> is money disbursed to a project, not money spent. The portal does not yet hold spending or physical progress, so neither is reported.</li>
            <li>Portfolio figures are as at {fmtDay(f.as_at)}{rep.kind === "reconstructed" ? ", rebuilt from the Activity Log" : ""}; risks, PDDs, carry forward and past projects are as at {fmtDay(f.built_at)}. Calculation {f.calc_version}.</li>
            <li>Projects without a PM are listed from today's assignments.</li>
          </ul>
        </div>
      </>)}
    </div>
  );
}


/* ── Phone reader (Wave 3) ─────────────────────────────────────────────────────
   On phones the A4 pages were zoomed or squeezed; the reader shows the same report as a native reading view
   in the portal's theme: a hero, sections as cards, figures as KCards, tables as phone cards and a sticky
   section bar. Every figure is read from rep.figures (the frozen report), with the same wording and the
   same formatting as the A4 document. Save as PDF still prints the A4 pages (the reader is hidden then). */
const READER_SECTIONS = [["summary", "Summary"], ["month", "This month"], ["pipeline", "Pipeline"], ["funding", "Funding"],
  ["sites", "Where it sits"], ["largest", "Ten largest"], ["risks", "Risks"], ["carry", "Carry forward"], ["register", "Register"], ["notes", "Definitions"]];

function ReaderCard({ T, id, icon, title, insight, color, children }) {
  return (
    <section id={`br-r-${id}`} data-reader-section={id} className="ds-rise" style={{ scrollMarginTop:60, margin:`0 ${SP.lg}px ${SP.md}px`, padding:`${SP.lg}px`,
      borderRadius:R.lg, background:T.surface, border:`1px solid ${T.border}`, boxShadow:T.shadowSm, minWidth:0 }}>
      <SectionHead T={T} icon={icon} title={title} insight={insight} color={color} />
      {children}
    </section>
  );
}
const RowLine = ({ T, label, value, strong, sub }) => (
  <div style={{ display:"flex", alignItems:"baseline", gap:SP.sm, padding:"7px 0", borderBottom:`1px solid ${T.border}`, minWidth:0 }}>
    <div style={{ flex:1, minWidth:0, fontSize:13, color:T.textSoft || T.text, overflowWrap:"anywhere" }}>{label}{sub && <div style={{ ...TYPE.caption, color:T.muted }}>{sub}</div>}</div>
    <div style={{ fontSize:13, fontWeight: strong ? 700 : 600, color:T.text, fontVariantNumeric:"tabular-nums", whiteSpace:"nowrap" }}>{value}</div>
  </div>
);
const Fact = ({ T, label, children }) => (
  <div style={{ minWidth:0 }}>
    <div style={{ ...TYPE.label, fontSize:9.5, color:T.muted }}>{label}</div>
    <div style={{ fontSize:13, fontWeight:600, color:T.text, marginTop:2, fontVariantNumeric:"tabular-nums", overflowWrap:"anywhere" }}>{children}</div>
  </div>
);
const readerList = (T) => ({ margin:"0 0 0 18px", padding:0, fontSize:13.5, lineHeight:1.65, color:T.text });

function ReaderDelta({ T, v, money, since }) {
  if (v == null) return <span>no earlier report</span>;
  if (!v) return <span>no change since {since}</span>;
  const up = v > 0;
  return <span><b style={{ color: hueText(T, up ? T.positive : T.danger) }}>{up ? "+" : "−"}{money ? fmtM(Math.abs(v)) : Math.abs(v)}</b> since {since}</span>;
}

function ReportReader({ T, rep }) {
  const f = rep.figures, h = f.headline, att = f.attention;
  const cmp = f.compare || null;
  const d = deltas(f, cmp);
  const since = cmp?.period ? cmp.period.split(" ")[0] : "";
  const title = rep.kind === "reconstructed" ? "Baseline (reconstructed)" : "Monthly Board Report";
  const asAtText = f.month_in_progress ? `as at ${fmtDay(f.as_at)} (month in progress)` : `as at the end of ${f.period} (${fmtDay(new Date(new Date(f.as_at).getTime() - 1).toISOString())})`;
  const thisMonth = f.funding.months.find(m => m.ym === f.ym);
  const gold = goldText(T);
  const pal = { ink:T.text, muted:T.muted, line:T.border, plan:T.blueBright, rel:T.gold, track: T.mode === "dark" ? "rgba(255,255,255,0.09)" : "rgba(16,42,71,0.10)", mark:`${T.gold}1F` };
  const maxStageDf = Math.max(1, ...f.stages.map(s => s.df));
  const stageTotal = f.stages.reduce((a, s) => a + s.count, 0);
  const big = biggestStage(f.stages);
  const [active, setActive] = useState("summary");
  const [allReg, setAllReg] = useState(false);
  const navRef = useRef(null);

  // Which section is on screen: the last one whose top has passed the sticky bar.
  useEffect(() => {
    const root = navRef.current?.closest(".br-scroll");
    if (!root) return;
    const onScroll = () => {
      const top = root.getBoundingClientRect().top + 72;
      let cur = READER_SECTIONS[0][0];
      for (const [id] of READER_SECTIONS) { const el = document.getElementById(`br-r-${id}`); if (el && el.getBoundingClientRect().top <= top) cur = id; }
      setActive(a => a === cur ? a : cur);
    };
    root.addEventListener("scroll", onScroll, { passive:true });
    return () => root.removeEventListener("scroll", onScroll);
  }, []);
  // Keep the active chip in view inside the bar (the bar scrolls sideways on its own; the page never does).
  useEffect(() => {
    const bar = navRef.current, chip = bar?.querySelector(`[data-chip="${active}"]`);
    if (bar && chip) bar.scrollTo({ left: chip.offsetLeft - bar.clientWidth / 2 + chip.offsetWidth / 2, behavior:"smooth" });
  }, [active]);
  const go = (id) => {
    const el = document.getElementById(`br-r-${id}`), root = navRef.current?.closest(".br-scroll");
    if (!el || !root) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    root.scrollTo({ top: root.scrollTop + el.getBoundingClientRect().top - root.getBoundingClientRect().top - 56, behavior: reduce ? "auto" : "smooth" });
    setActive(id);
  };

  const reg = allReg ? f.register : f.register.slice(0, 12);
  return (
    <div className="br-reader" data-reader="" style={{ paddingBottom:SP.xl, minWidth:0 }}>
      <div style={{ padding:`0 ${SP.lg}px ${SP.md}px` }}>
        <PageHero T={T} compact kicker={rep.kind === "reconstructed" ? "Baseline · reconstructed" : `${title} · ${f.period}`} icon={FileBarChart}
          title={`PKR ${fmtM(h.released_total)} released of ${fmtM(h.df_total)}; ${h.approved_count} project${h.approved_count === 1 ? "" : "s"} approved`}
          sub={`FY 2026-27 capital projects (CAPEX) · DF Recommended basis · figures ${asAtText}`} />
      </div>

      <nav ref={navRef} className="br-rnav" aria-label="Report sections" style={{ position:"sticky", top:-12, zIndex:5, display:"flex", gap:6, overflowX:"auto",
        padding:`8px ${SP.lg}px`, marginBottom:SP.md, background: T.mode === "dark" ? "rgba(10,20,36,0.92)" : "rgba(238,242,247,0.94)",
        backdropFilter:"blur(10px)", WebkitBackdropFilter:"blur(10px)", borderBottom:`1px solid ${T.border}` }}>
        {READER_SECTIONS.map(([id, label]) => {
          const on = id === active;
          return <button key={id} type="button" data-chip={id} aria-current={on ? "true" : undefined} onClick={() => go(id)} className="pmo-focusable"
            style={{ flexShrink:0, border:`1px solid ${on ? gold : T.border}`, borderRadius:R.pill, padding:"6px 12px", cursor:"pointer",
              font:`600 12px ${TYPE.body.fontFamily}`, background: on ? `${T.gold}24` : T.surface, color: on ? gold : T.muted, transition:"background .2s, color .2s" }}>{label}</button>;
        })}
      </nav>

      <ReaderCard T={T} id="summary" icon={FileBarChart} title="Executive summary" insight="The five figures the Board follows each month">
        <KpiGrid min={140}>
          <KCard T={T} compact index={0} label="Total CAPEX portfolio" value={`PKR ${fmtM(h.df_total)}`} color={T.blueBright}
            sub={<>{h.capex_count} projects · <ReaderDelta T={T} v={d?.df_total} money since={since} /></>} />
          <KCard T={T} compact index={1} label="Approved" value={`PKR ${fmtM(h.approved_bac)}`} color={STEP.approved} meter={h.df_total ? h.approved_bac / h.df_total : 0}
            sub={<>{h.approved_count} projects · <ReaderDelta T={T} v={d?.approved_bac} money since={since} /></>} />
          <KCard T={T} compact index={2} label="Released" value={`PKR ${fmtM(h.released_total)}`} color={STEP.released} meter={h.released_pct_of_df || 0}
            sub={<>{fmtPct(h.released_pct_of_df)} of DF · <ReaderDelta T={T} v={d?.released_total} money since={since} /></>} />
          <KCard T={T} compact index={3} label="Approved, not yet released" value={`PKR ${fmtM(h.approved_not_released)}`} color={T.warning}
            sub={<ReaderDelta T={T} v={d?.approved_not_released} money since={since} />} />
          <KCard T={T} compact index={4} label="Of which PMDC" value={`PKR ${fmtM(h.pmdc_df)}`} color={T.violet || T.blueBright}
            sub={`${h.pmdc_count} projects · inside CAPEX`} />
          <KCard T={T} compact index={5} label="Investment (outside CAPEX)" value={`PKR ${fmtM(h.investment_df)}`} color={T.info || T.blueBright}
            sub={`${h.investment_count} projects · PKR ${fmtM(h.investment_released)} released`} />
        </KpiGrid>
        <div style={{ ...TYPE.caption, color:T.muted, marginTop:SP.sm }}>Approved: {h.approved_in_execution} in execution, {h.approved_closed} closed. Approved, not yet released = approved budget less released, on approved projects.</div>
        {rep.note && rep.note.trim() && (
          <div style={{ ...tintBanner(T, T.gold), marginTop:SP.md, padding:"12px 14px", fontSize:13.5, lineHeight:1.6, whiteSpace:"pre-wrap", color:T.text }}>
            {rep.note.trim()}<div style={{ ...TYPE.caption, color:T.muted, marginTop:4 }}>— Project Management Office</div>
          </div>
        )}
      </ReaderCard>

      <ReaderCard T={T} id="month" icon={CheckCircle2} title="This month" insight="Worked out from the figures; nothing here is typed by hand" color={T.positive}>
        <ul style={readerList(T)}><ThisMonthItems f={f} thisMonth={thisMonth} /></ul>
        <div style={{ height:1, background:T.border, margin:`${SP.md}px 0` }} />
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}><AlertCircle size={15} color={hueText(T, T.warning)} />
          <span style={{ fontFamily:brandSerif(), fontSize:16, fontWeight:600, color:T.text }}>Needs attention</span></div>
        <ul style={readerList(T)}><AttentionItems att={att} /></ul>
      </ReaderCard>

      <ReaderCard T={T} id="pipeline" icon={History} title="Approval pipeline" color={T.blueBright}
        insight={big ? `${big.label} is the largest group: ${big.count} of ${stageTotal} projects` : "CAPEX projects at each stage"}>
        <div style={{ display:"flex", alignItems:"center", gap:SP.md, marginBottom:SP.md }}>
          <StageRing stages={f.stages} size={112} pal={pal} />
          <div style={{ ...TYPE.caption, color:T.muted, lineHeight:1.5 }}>CAPEX projects at each stage at the end of the period; DF Recommended in PKR.</div>
        </div>
        {f.stages.map((s, i) => (
          <div key={s.stage} style={{ padding:"7px 0", borderBottom:`1px solid ${T.border}` }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, fontSize:13 }}>
              <span style={{ width:9, height:9, borderRadius:3, background:stageHue(s.stage), flexShrink:0 }} />
              <span style={{ flex:1, minWidth:0, color:T.text, fontWeight:600 }}>{s.label}</span>
              <span style={{ color:T.text, fontVariantNumeric:"tabular-nums", whiteSpace:"nowrap" }}><b>{s.count}</b> · {fmtM(s.df)}</span>
            </div>
            <div style={{ height:5, borderRadius:R.pill, background:pal.track, marginTop:6, overflow:"hidden" }}>
              <div className="ds-grow" style={{ width:`${(s.df / maxStageDf) * 100}%`, height:"100%", background:stageHue(s.stage), borderRadius:R.pill, animationDelay:`${i * 60}ms` }} />
            </div>
          </div>
        ))}
        {cmp?.stages && <div style={{ ...TYPE.caption, color:T.muted, marginTop:SP.sm }}>Since {since}: {f.stages.map(s => { const p = cmp.stages.find(x => x.stage === s.stage)?.count || 0; return s.count - p ? `${s.label} ${s.count - p > 0 ? "+" : "−"}${Math.abs(s.count - p)}` : null; }).filter(Boolean).join(" · ") || "no change"}.</div>}
        <div style={{ marginTop:SP.lg }}>
          <div style={{ fontFamily:brandSerif(), fontSize:16, fontWeight:600, color:T.text }}>Moved to Approved this month ({f.moved_to_approved.length})</div>
          <div style={{ ...TYPE.caption, color:T.muted, margin:"2px 0 10px" }}>Approved or Closed at the end of the month but not at its start; the portal stage date, which is not the MT sanction date</div>
          {f.moved_to_approved.length ? (
            <PhoneCards T={T} data-list="report-moved" rows={f.moved_to_approved} render={(p) => <>
              <NameCell T={T} name={p.name} code={p.code || null} sub={p.campus} />
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px 12px", marginTop:10 }}>
                <Fact T={T} label="Approved (PKR)">{fmtPKR(p.bac)}</Fact><Fact T={T} label="Released (PKR)">{fmtPKR(p.released)}</Fact>
              </div></>} />
          ) : <div style={{ fontSize:13, color:T.muted }}>None.</div>}
        </div>
      </ReaderCard>

      <ReaderCard T={T} id="funding" icon={RefreshCw} title="Funding: planned against released" insight="Cumulative; released by each project's budget release date" color={T.gold}>
        <CumulativeChart months={f.funding.months} upTo={f.ym} pal={pal} W={330} Hh={180} />
        <LegendRow T={T} items={[{ label:"Planned (cash-flow plan)", color:pal.plan, dash:true, line:true }, { label:"Released", color:pal.rel, line:true }]} />
        <div style={{ ...TYPE.label, color:T.muted, margin:`${SP.md}px 0 2px` }}>Month by month · PKR millions</div>
        <MonthBars months={f.funding.months} upTo={f.ym} pal={pal} h={150} W={330} />
        <div style={{ marginTop:SP.sm }}>
          <div style={{ display:"grid", gridTemplateColumns:"minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr)", gap:8, ...TYPE.label, fontSize:9.5, color:T.muted, padding:"6px 8px", borderBottom:`1px solid ${T.border}` }}>
            <span>Month</span><span style={{ textAlign:"right" }}>Planned</span><span style={{ textAlign:"right" }}>Released</span></div>
          {f.funding.months.map(m => (
            <div key={m.ym} style={{ display:"grid", gridTemplateColumns:"minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr)", gap:8, alignItems:"baseline", padding:"7px 8px", borderBottom:`1px solid ${T.border}`,
              fontSize:13, fontVariantNumeric:"tabular-nums", color:T.text, background: m.ym === f.ym ? `${T.gold}14` : undefined, borderRadius: m.ym === f.ym ? R.sm : undefined }}>
              <span style={{ fontWeight: m.ym === f.ym ? 700 : 500, minWidth:0 }}>{periodOf(m.ym).short}
                <div style={{ ...TYPE.caption, fontSize:10.5, color:T.muted, fontWeight:400 }}>to date {fmtM(m.plan_cum)} / {m.released_cum == null ? "—" : fmtM(m.released_cum)}</div></span>
              <span style={{ textAlign:"right" }}>{fmtM(m.plan)}</span>
              <span style={{ textAlign:"right", fontWeight:600 }}>{m.released == null ? "—" : fmtM(m.released)}
                {m.released != null && <div style={{ ...TYPE.caption, fontSize:10.5, color:T.muted, fontWeight:400 }}>{m.released_count} project{m.released_count === 1 ? "" : "s"}</div>}</span>
            </div>
          ))}
          <div style={{ ...TYPE.caption, fontSize:10.5, color:T.muted, marginTop:4 }}>"to date" = planned / released, cumulative.</div>
        </div>
        <div style={{ ...TYPE.caption, color:T.muted, lineHeight:1.55, marginTop:SP.md }}>
          The cash-flow plan (PKR {fmtM(f.funding.plan_total)} on current projects, CAPEX including PMDC) has not been revised since it was loaded; {planNote(f, h)}
          {f.funding.plan_on_deleted ? ` A further PKR ${fmtM(f.funding.plan_on_deleted)} is planned on a project that no longer exists.` : ""}
          {" "}This chart places each project's released amount in the month of its budget release date (one date per project, so a later top-up counts in the month of the first release); "released this month" in This month is what was recorded in the portal during the month.
          {f.funding.released_undated ? ` ${f.funding.released_undated} released project(s) have no release date and are not in the monthly figures.` : ""}
          {" "}Released means disbursed to the project, not spent.
        </div>
      </ReaderCard>

      <ReaderCard T={T} id="sites" icon={Users} title="Where the portfolio sits" insight="CAPEX; approved = stage Approved or Closed" color={T.positive}>
        <LegendRow T={T} items={moneyLegend(T)} />
        <div style={{ marginTop:SP.sm }}>
          {f.breakdown.campus.map((g, i) => (
            <div key={g.key} style={{ padding:"9px 0", borderBottom:`1px solid ${T.border}` }}>
              <div style={{ display:"flex", alignItems:"baseline", gap:8 }}>
                <span style={{ flex:1, minWidth:0, fontSize:13.5, fontWeight:600, color:T.text, overflowWrap:"anywhere" }}>{g.label}</span>
                <span style={{ fontSize:13, fontWeight:700, color:T.text, fontVariantNumeric:"tabular-nums" }}>{fmtM(g.df)}</span>
              </div>
              <div style={{ position:"relative", height:5, borderRadius:R.pill, background:pal.track, margin:"6px 0 5px", overflow:"hidden" }}>
                <span className="ds-grow" style={{ position:"absolute", left:0, top:0, bottom:0, width:`${g.df ? Math.min(100, g.bac / g.df * 100) : 0}%`, background:STEP.approved, opacity:.85, borderRadius:R.pill, animationDelay:`${i * 50}ms` }} />
                <span className="ds-grow" style={{ position:"absolute", left:0, top:0, bottom:0, width:`${g.df ? Math.min(100, g.released / g.df * 100) : 0}%`, background:STEP.released, borderRadius:R.pill, animationDelay:`${i * 50 + 120}ms` }} />
              </div>
              <div style={{ ...TYPE.caption, color:T.muted, fontVariantNumeric:"tabular-nums" }}>{g.count} projects · approved {fmtM(g.bac)} · released {fmtM(g.released)} ({g.df ? fmtPct(g.released / g.df, 0) : "—"})</div>
            </div>
          ))}
        </div>
        {[["Organisation", f.breakdown.organisation], ["Segment", f.breakdown.segment]].map(([l, list]) => (
          <div key={l} style={{ marginTop:SP.lg }}>
            <div style={{ ...TYPE.label, color:T.muted, marginBottom:2 }}>{l} · projects · DF Rec. · released</div>
            {list.map(g => <RowLine key={g.key} T={T} label={g.label} sub={`${g.count} projects · released ${fmtM(g.released)}`} value={fmtM(g.df)} />)}
          </div>
        ))}
      </ReaderCard>

      <ReaderCard T={T} id="largest" icon={FileBarChart} title="Ten largest CAPEX projects" insight="By DF Recommended" color={T.gold}>
        <PhoneCards T={T} data-list="report-top" rows={f.top} render={(p) => <>
          <NameCell T={T} name={p.name} code={p.code || null} sub={p.campus} />
          <div style={{ marginTop:8 }}><StageDots T={T} stage={p.stage} /></div>
          <div style={{ marginTop:8 }}><MoneyBar T={T} align="left" fmt={fmtM} track={p.df} approved={p.bac} released={p.released} value={p.df} label="DF" /></div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px 12px", marginTop:8 }}>
            <Fact T={T} label="Approved">{fmtM(p.bac)}</Fact><Fact T={T} label="Released">{fmtM(p.released)}</Fact>
          </div></>} />
      </ReaderCard>

      <ReaderCard T={T} id="risks" icon={AlertCircle} title="Risks" color={T.danger}
        insight={`Open risks from the Risk Register, as at ${fmtDay(f.built_at)}; register last reviewed ${f.risks.last_reviewed ? fmtDay(f.risks.last_reviewed) : "—"}`}>
        <KpiGrid min={70}>
          {[["Critical", "critical", T.danger], ["High", "high", T.warning], ["Medium", "medium", T.blueBright], ["Low", "low", T.positive]].map(([l, k, c], i) =>
            <KCard key={k} T={T} compact index={i} label={l} value={String(f.risks.by_severity[k] || 0)} color={c} />)}
        </KpiGrid>
        <div style={{ marginTop:SP.md }}>
          <PhoneCards T={T} data-list="report-risks" rows={f.risks.top} rowKey={(r, i) => i} render={(r) => {
            const c = { critical:T.danger, high:T.warning, medium:T.blueBright, low:T.positive }[r.severity] || T.muted;
            return <>
              <div style={{ display:"flex", gap:8, alignItems:"flex-start" }}>
                <div style={{ flex:1, minWidth:0 }}><NameCell T={T} name={r.project} code={r.code || null} /></div>
                <span style={{ flexShrink:0, padding:"2px 9px", borderRadius:R.pill, background:`${c}22`, color:hueText(T, c), fontSize:11, fontWeight:700, textTransform:"capitalize" }}>{r.severity}</span>
              </div>
              <div style={{ fontSize:13.5, color:T.text, marginTop:8, lineHeight:1.5 }}>{r.title}</div>
              {r.mitigation && <div style={{ ...TYPE.caption, color:T.muted, marginTop:4, lineHeight:1.5 }}>Mitigation: {r.mitigation}</div>}
              <div style={{ ...TYPE.caption, color:T.muted, marginTop:6 }}>Owner: <span style={{ color:T.text }}>{r.owner || "—"}</span></div>
            </>; }} />
        </div>
      </ReaderCard>

      <ReaderCard T={T} id="carry" icon={History} title="Carry forward" insight="Finance's pending payments from FY 2025-26; not part of FY 2026-27 CAPEX" color={T.warning}>
        <div style={{ fontSize:22, fontWeight:700, color:T.text, fontVariantNumeric:"tabular-nums" }}>PKR {fmtM(f.carry.amount)} <span style={{ fontSize:12.5, fontWeight:400, color:T.muted }}>on {f.carry.count} lines</span></div>
        <div style={{ marginTop:SP.sm }}>{f.carry.by_status.map(s => <RowLine key={s.status} T={T} label={s.status} sub={`${s.count} lines`} value={fmtM(s.amount)} />)}</div>
        {f.carry.credits > 0 && <div style={{ ...TYPE.caption, color:T.muted, marginTop:6 }}>Includes {f.carry.credits} credit line{f.carry.credits === 1 ? "" : "s"} (negative amounts) as given by Finance.</div>}
        <div style={{ height:1, background:T.border, margin:`${SP.lg}px 0 ${SP.md}px` }} />
        <div style={{ fontFamily:brandSerif(), fontSize:16, fontWeight:600, color:T.text }}>Past projects</div>
        <div style={{ ...TYPE.caption, color:T.muted, marginBottom:6 }}>Projects from earlier fiscal years still open</div>
        <div style={{ fontSize:22, fontWeight:700, color:T.text }}>{f.past.open} <span style={{ fontSize:12.5, fontWeight:400, color:T.muted }}>projects still open</span></div>
        <RowLine T={T} label="Approved" value={fmtM(f.past.approved)} />
        <RowLine T={T} label="Released" value={`${fmtM(f.past.released)} (${fmtPct(f.past.released_pct, 0)})`} />
        <RowLine T={T} label={'Marked "No progress"'} value={`${f.past.no_progress} projects`} />
        <RowLine T={T} label="Open since release: under 6 months / 6–12 / over a year" value={`${f.past.ages.under6} / ${f.past.ages["6to12"]} / ${f.past.ages.over12}`} />
      </ReaderCard>

      <ReaderCard T={T} id="register" icon={Users} title="Project register" insight={`Every CAPEX project at the end of the period, by campus (${f.register.length})`} color={T.blueBright}>
        <PhoneCards T={T} data-list="report-register" gap={6} rows={reg} render={(p) => <>
          <NameCell T={T} name={p.name} code={p.code || null} sub={`${p.campus} · ${p.pm || "Not assigned"}`} />
          <div style={{ marginTop:6 }}><StageDots T={T} stage={p.stage} /></div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginTop:8 }}>
            <Fact T={T} label="DF Rec.">{fmtM(p.df, 2)}</Fact><Fact T={T} label="Approved">{p.bac ? fmtM(p.bac, 2) : "—"}</Fact><Fact T={T} label="Released">{p.released ? fmtM(p.released, 2) : "—"}</Fact>
          </div></>} />
        {f.register.length > 12 && <div style={{ marginTop:SP.md }}>
          <Button T={T} variant="ghost" onClick={() => setAllReg(v => !v)}>{allReg ? "Show fewer" : `Show all ${f.register.length} projects`}</Button></div>}
      </ReaderCard>

      <ReaderCard T={T} id="notes" icon={Eye} title="Definitions" insight="And what this report does not cover" color={T.muted}>
        <ul style={{ ...readerList(T), fontSize:12.5, color:T.textSoft || T.text }}>
          <li><b>Approved</b> = stage Approved or Closed in the portal (after DF → ED → MT). A PDD approved on E-PDD is not an approved project.</li>
          <li><b>DF Recommended</b> is the base for the CAPEX total. <b>PMDC</b> projects are inside CAPEX and shown separately. <b>Investment</b> projects and <b>carry forward</b> are outside CAPEX.</li>
          <li><b>Released</b> is money disbursed to a project, not money spent. The portal does not yet hold spending or physical progress, so neither is reported.</li>
          <li>Portfolio figures are as at {fmtDay(f.as_at)}{rep.kind === "reconstructed" ? ", rebuilt from the Activity Log" : ""}; risks, PDDs, carry forward and past projects are as at {fmtDay(f.built_at)}. Calculation {f.calc_version}.</li>
          <li>Projects without a PM are listed from today's assignments.</li>
        </ul>
        <div style={{ ...TYPE.caption, color:T.muted, marginTop:SP.md }}>Riphah International University · Project Management Office · {title} · {f.period}. Save as PDF gives the A4 pages.</div>
      </ReaderCard>
    </div>
  );
}

/* ── Recipients ────────────────────────────────────────────────────────────── */
function RecipientsModal({ T, session, supa, rep, current, seen = {}, publishing, onClose, onDone, isMobile }) {
  const [people, setPeople] = useState([]);
  const [sel, setSel] = useState(() => new Set(current));
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  useEffect(() => {
    supa("/rest/v1/user_profiles?is_active=eq.true&select=id,full_name,username,role,email&order=full_name.asc", {}, session.access_token)
      .then(r => setPeople((r || []).filter(u => u.id !== session.user_id))).catch(e => setErr(e.message));
  }, [supa, session]);
  const ROLE = { guest: "Senior management (guests)", pmo: "PMO", project_manager: "Project managers" };
  const groups = ["guest", "pmo", "project_manager"].map(r => ({ r, list: people.filter(p => p.role === r && `${p.full_name} ${p.username}`.toLowerCase().includes(q.toLowerCase())) }));
  const toggle = (id) => setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const save = async () => {
    setBusy(true); setErr(null);
    try {
      const was = new Set(current), now = [...sel];
      const added = now.filter(id => !was.has(id)), gone = [...was].filter(id => !sel.has(id));
      if (now.length) await supa("/rest/v1/board_report_recipients?on_conflict=report_id,user_id", { method:"POST",
        headers:{ Prefer:"resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify(now.map(user_id => ({ report_id: rep.id, user_id, removed: false }))) }, session.access_token);
      if (gone.length) await supa(`/rest/v1/board_report_recipients?report_id=eq.${rep.id}&user_id=in.(${gone.join(",")})`, { method:"PATCH",
        headers:{ Prefer:"return=minimal" }, body: JSON.stringify({ removed: true }) }, session.access_token);
      if (publishing && !(await patchDraft(supa, session.access_token, rep.id, { status: "published" })))
        throw new Error("This report was already published (perhaps from another tab). Reopen it to manage recipients.");
      let pushed = 0;
      const toTell = publishing ? now : added;
      if (toTell.length) {
        const r = await supa("/functions/v1/board-report-notify", { method:"POST", body: JSON.stringify({ report_id: rep.id, action:"push", user_ids: toTell }) }, session.access_token).catch(() => null);
        pushed = r?.pushed || 0;
      }
      supa("/rest/v1/activity_log", { method:"POST", headers:{ Prefer:"return=minimal" }, body: JSON.stringify({
        actor_id: session.user_id, actor_name: session.full_name || session.username, actor_role: session.role,
        action: publishing ? "published" : "updated", entity_type: "board_reports", entity_id: rep.id,
        summary: publishing ? `Published "${rep.title}" to ${now.length} people` : `Shared "${rep.title}": ${added.length} added, ${gone.length} removed`,
        details: { recipients: now.length, added: added.length, removed: gone.length } }) }, session.access_token).catch(() => {});
      onDone({ count: now.length, added: added.length, pushed });
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  return (
    <Modal T={T} icon={Users} isMobile={isMobile} width={560} onClose={onClose} zIndex={1350}
      title={publishing ? "Publish and share" : "Who receives this report"}
      sub={publishing ? "The figures are frozen when you publish. Each person gets a push and sees the report at their next sign-in." : "People you add get a push and a pop-up at their next sign-in."}
      footer={<><Button T={T} variant="ghost" onClick={onClose}>Cancel</Button>
        <Button T={T} variant="primary" icon={Send} loading={busy} disabled={busy || (publishing && !sel.size)} onClick={save}>
          {publishing ? `Publish to ${sel.size} ${sel.size === 1 ? "person" : "people"}` : "Save"}</Button></>}>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search people…" style={{ width:"100%", boxSizing:"border-box", background:T.inputBg,
        border:`1px solid ${T.inputBorder}`, borderRadius:R.md, padding:"9px 12px", fontSize:13.5, color:T.text, fontFamily:TYPE.body.fontFamily, outline:"none", marginBottom:SP.md }} />
      {groups.map(g => g.list.length ? (
        <div key={g.r} style={{ marginBottom:SP.lg }}>
          <div style={{ display:"flex", alignItems:"center", marginBottom:6 }}>
            <span style={{ ...TYPE.label, color:T.muted }}>{ROLE[g.r]}</span>
            <button type="button" className="pmo-focusable" onClick={() => setSel(s => { const n = new Set(s); const all = g.list.every(p => n.has(p.id)); g.list.forEach(p => all ? n.delete(p.id) : n.add(p.id)); return n; })}
              style={{ marginLeft:"auto", border:0, background:"none", color:T.textOf(BRAND.blue), fontSize:12, cursor:"pointer" }}>
              {g.list.every(p => sel.has(p.id)) ? "Clear all" : "Select all"}</button>
          </div>
          {g.list.map(p => (
            <label key={p.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"7px 8px", borderRadius:R.md, cursor:"pointer",
              background: sel.has(p.id) ? `${BRAND.blue}14` : "transparent", border:`1px solid ${sel.has(p.id) ? `${BRAND.blue}33` : "transparent"}` }}>
              <input type="checkbox" checked={sel.has(p.id)} onChange={() => toggle(p.id)} style={{ accentColor:BRAND.gold }} />
              {/* Wave 2: initials avatar; a green ring when they have opened this report. */}
              <span aria-hidden="true" style={{ width:30, height:30, borderRadius:"50%", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center",
                background:`${BRAND.blue}26`, color:T.textOf(BRAND.blue), fontSize:11, fontWeight:700,
                boxShadow: seen[p.id] ? `0 0 0 2px ${T.positive}` : "none" }}>{nameInitials(p.full_name || p.username || "?", "?")}</span>
              <span style={{ minWidth:0, flex:1, display:"flex", flexDirection:"column" }}>
                <span style={{ fontSize:13, color:T.text, fontWeight:600 }}>{p.full_name || p.username}</span>
                <span style={{ fontSize:11.5, color:T.muted, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{p.email || p.username}</span>
              </span>
              {current.includes(p.id) && <span style={{ fontSize:10.5, fontWeight:700, padding:"2px 8px", borderRadius:R.pill, whiteSpace:"nowrap",
                background: seen[p.id] ? `${T.positive}1F` : `${T.muted}1A`, color: seen[p.id] ? T.textOf(T.positive) : T.muted }}>
                {seen[p.id] ? `Opened ${fmtDay(seen[p.id])}` : "Not opened"}</span>}
            </label>
          ))}
        </div>
      ) : null)}
      {err && <div style={{ color:T.textOf(T.danger), fontSize:12.5 }}>{err}</div>}
    </Modal>
  );
}

/* ── The viewer (full screen; the document is what prints) ─────────────────── */
// The latest published report for an earlier month: what a report is compared with.
async function comparisonFor(supa, token, ym) {
  const r = await supa(`/rest/v1/board_reports?status=eq.published&period=lt.${ym}-01&select=id,period,kind,headline:figures->headline,stages:figures->stages,label:figures->>period&order=period.desc,published_at.desc&limit=1`, {}, token).catch(() => []);
  const c = r?.[0];
  return c ? { id: c.id, ym: String(c.period).slice(0, 7), period: c.label, kind: c.kind, headline: c.headline, stages: c.stages } : null;
}
// Changes to a report only while it is a draft; returns false if it was already published.
async function patchDraft(supa, token, id, body) {
  const r = await supa(`/rest/v1/board_reports?id=eq.${id}&status=eq.draft`, { method:"PATCH", headers:{ Prefer:"return=representation" }, body: JSON.stringify(body) }, token);
  return Array.isArray(r) && r.length > 0;
}

function ReportViewer({ T, session, supa, rep, recipients, onClose, onChanged, isMobile }) {
  usePrintStyles();
  const isPMO = session.role === "pmo";
  const [modal, setModal] = useState(null);       // "publish" | "share" | "email" | "discard"
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState(null);
  const [note, setNote] = useState(rep.note || "");
  const draft = rep.status === "draft";
  const live = recipients.filter(r => !r.removed);
  // Phones: the pages reflow to the screen (br-reflow in usePrintStyles); printing still gives the A4 pages.

  useEffect(() => {
    if (!isPMO && rep.status === "published")
      supa(`/rest/v1/board_report_recipients?report_id=eq.${rep.id}&user_id=eq.${session.user_id}&seen_at=is.null`, { method:"PATCH",
        headers:{ Prefer:"return=minimal" }, body: JSON.stringify({ seen_at: new Date().toISOString() }) }, session.access_token).then(() => onChanged?.()).catch(() => {});
  }, [rep.id]);   // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = async () => {
    setBusy("refresh"); setMsg(null);
    try {
      const rows = await loadReportRows(p => supa(`/rest/v1/${p}`, {}, session.access_token));
      const per = periodOf(ymOf(rep)), now = new Date().toISOString();
      const asAt = per.end < now ? per.end : now;
      const compare = await comparisonFor(supa, session.access_token, ymOf(rep));
      const figures = computeFigures(rows, { ym: ymOf(rep), asAt, builtAt: now, compare });
      const ok = await patchDraft(supa, session.access_token, rep.id, { figures, as_at: asAt, calc_version: CALC_VERSION, note });
      setMsg(ok ? { ok:true, t:"Figures refreshed from today's data." } : { ok:false, t:"This report has already been published; its figures can't change." }); onChanged?.();
    } catch (e) { setMsg({ ok:false, t:e.message }); }
    setBusy(null);
  };
  const saveNote = async () => {
    if ((rep.note || "") === note || rep.status !== "draft") return;
    await patchDraft(supa, session.access_token, rep.id, { note }).catch(() => {});
    onChanged?.();
  };
  const email = async () => {
    setBusy("email"); setMsg(null);
    try {
      const r = await supa("/functions/v1/board-report-notify", { method:"POST", body: JSON.stringify({ report_id: rep.id, action:"email" }) }, session.access_token);
      setMsg({ ok: !r.failed?.length, t: `Emailed to ${r.emailed} ${r.emailed === 1 ? "person" : "people"}.${r.failed?.length ? ` ${r.failed.length} failed.` : ""}` });
      onChanged?.();
    } catch (e) { setMsg({ ok:false, t:e.message }); }
    setBusy(null); setModal(null);
  };
  const discard = async () => {
    const ok = await patchDraft(supa, session.access_token, rep.id, { status:"discarded" }).catch(() => false);
    if (!ok) { setModal(null); setMsg({ ok:false, t:"Already published, so it can't be discarded." }); onChanged?.(); return; }
    supa("/rest/v1/activity_log", { method:"POST", headers:{ Prefer:"return=minimal" }, body: JSON.stringify({
      actor_id: session.user_id, actor_name: session.full_name || session.username, actor_role: session.role,
      action: "updated", entity_type: "board_reports", entity_id: rep.id, summary: `Discarded the draft "${rep.title}"`, details: { status: "discarded" } }) }, session.access_token).catch(() => {});
    onChanged?.(); onClose();
  };

  const chip = rep.kind === "reconstructed" ? ["Baseline · reconstructed", T.muted] : draft ? ["Draft · only the PMO sees it", "#D89840"] : ["Published", T.positive];
  return createPortal(
    <div className="br-print-root" data-tour="report-viewer" style={{ position:"fixed", inset:0, zIndex:1300, background:T.page, display:"flex", flexDirection:"column" }}>
      <div className="br-toolbar" data-tour="report-toolbar" style={{ display:"flex", alignItems:"center", gap:SP.sm, flexWrap:"wrap", padding:`${SP.md}px ${SP.lg}px`, borderBottom:`1px solid ${T.border}`, background:T.surface }}>
        <Button T={T} variant="ghost" icon={ArrowLeft} onClick={onClose} data-tour="report-back">Back</Button>
        <div style={{ minWidth:0, flex: isMobile ? "1 1 calc(100% - 110px)" : 1 }}>
          <div style={{ ...TYPE.h3, color:T.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{rep.title}</div>
          <div style={{ ...TYPE.caption, color:T.muted }}><span data-tour="report-chip" style={{ color:chip[1], fontWeight:700 }}>{chip[0]}</span>
            {isPMO && rep.status === "published" && rep.kind !== "reconstructed" && <> · shared with {live.length} · opened by {live.filter(r => r.seen_at).length}</>}</div>
        </div>
        {isMobile && <div style={{ flexBasis:"100%", height:0 }} />}
        {msg && <span style={{ fontSize:12.5, color: msg.ok ? T.textOf(T.positive) : T.textOf(T.danger), display:"flex", alignItems:"center", gap:5 }}>{msg.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}{msg.t}</span>}
        {canEditPmo(session) && draft && <Button T={T} variant="ghost" icon={RefreshCw} loading={busy === "refresh"} onClick={refresh} title="Rebuild the figures from today's data" aria-label="Refresh figures">{isMobile ? null : "Refresh figures"}</Button>}
        {canEditPmo(session) && draft && <Button T={T} variant="ghost" icon={Trash2} onClick={() => setModal("discard")} title="Discard" aria-label="Discard">{isMobile ? null : "Discard"}</Button>}
        {canEditPmo(session) && rep.status === "published" && rep.kind !== "reconstructed" && <Button T={T} variant="ghost" icon={Users} onClick={() => setModal("share")} title="Recipients" aria-label="Recipients">{isMobile ? null : "Recipients"}</Button>}
        {canEditPmo(session) && rep.status === "published" && rep.kind !== "reconstructed" && <Button T={T} variant="ghost" icon={Mail} loading={busy === "email"} disabled={!live.length} onClick={() => setModal("email")} title="Email report" aria-label="Email report">{isMobile ? null : "Email report"}</Button>}
        <Button T={T} variant="ghost" icon={Printer} onClick={printReport} title="Print, or choose Save as PDF" aria-label="Save as PDF">{isMobile ? null : "Save as PDF"}</Button>
        {canEditPmo(session) && draft && <Button T={T} variant="primary" icon={Send} onClick={async () => { await saveNote(); setModal("publish"); }}>Publish…</Button>}
      </div>
      {canEditPmo(session) && draft && (
        <div className="br-toolbar" style={{ padding:`${SP.sm}px ${SP.lg}px`, borderBottom:`1px solid ${T.border}`, background:T.surface, display:"flex", gap:SP.sm, alignItems:"center" }}>
          <span style={{ ...TYPE.label, color:T.muted, whiteSpace:"nowrap" }}>PMO note on page 1</span>
          <input value={note} onChange={e => setNote(e.target.value.slice(0, 800))} onBlur={saveNote} placeholder="Optional: a line for the Board, e.g. what to look at this month"
            style={{ flex:1, background:T.inputBg, border:`1px solid ${T.inputBorder}`, borderRadius:R.md, padding:"7px 11px", fontSize:13, color:T.text, fontFamily:TYPE.body.fontFamily, outline:"none" }} />
        </div>
      )}
      {AI_ON && canEditPmo(session) && draft && (
        <div className="br-toolbar" data-ai-draft-summary="" style={{ padding:`0 ${SP.lg}px ${SP.sm}px`, borderBottom:`1px solid ${T.border}`, background:T.surface, maxHeight:"45vh", overflow:"auto" }}>
          <Suspense fallback={null}>
            <DraftAI T={T} supa={supa} token={session.access_token} kind="monthly_summary" label="Draft the summary"
              context={() => `Monthly report "${rep.title}" (period ${ymOf(rep)}, figures as at ${rep.as_at || "today"}). The PMO note on page 1 is one or two short lines for the Board (at most 800 characters).${note.trim() ? ` Current note: ${note.trim()}` : ""}`}
              saveHint="Saved to the draft only when you leave the note box or press Publish."
              onApply={(t) => { const prev = note; setNote(t.slice(0, 800)); return { undo: () => setNote(prev), note: "Draft placed in the PMO note. Check it before you publish." }; }} />
          </Suspense>
        </div>
      )}
      <div className="br-scroll pmo-scroll" style={{ flex:1, overflow:"auto", padding: isMobile ? "12px 0" : "24px 12px", background: T.mode === "dark" ? "#0A1424" : "#DCE4EE" }}>
        {/* Phones (Wave 3): the reader on screen; the A4 pages stay in the page, hidden, so Save as PDF prints them. */}
        {isMobile && <ReportReader T={T} rep={{ ...rep, note }} />}
        <div className={isMobile ? "br-fit br-a4-print" : "br-fit"}>
          <ReportDocument rep={{ ...rep, note }} />
        </div>
      </div>
      {(modal === "publish" || modal === "share") && (
        <RecipientsModal T={T} session={session} supa={supa} rep={rep} isMobile={isMobile}
          current={live.map(r => r.user_id)} seen={Object.fromEntries(live.filter(r => r.seen_at).map(r => [r.user_id, r.seen_at]))} publishing={modal === "publish"} onClose={() => setModal(null)}
          onDone={(r) => { setModal(null); setMsg({ ok:true, t: modal === "publish" ? `Published to ${r.count}. Push sent to ${r.pushed}.` : `Saved. ${r.added ? `${r.added} added and notified.` : ""}` }); onChanged?.(); }} />
      )}
      {modal === "email" && (
        <Modal T={T} icon={Mail} width={460} isMobile={isMobile} zIndex={1350} onClose={() => setModal(null)} title="Email the report"
          sub={`Sends the headline figures and a link to the full report to the ${live.length} ${live.length === 1 ? "person" : "people"} it is shared with.`}
          footer={<><Button T={T} variant="ghost" onClick={() => setModal(null)}>Cancel</Button><Button T={T} variant="primary" icon={Mail} loading={busy === "email"} onClick={email}>Send email</Button></>}>
          <div style={{ fontSize:13, color:T.text, lineHeight:1.6 }}>{live.length ? "Each person gets one email, addressed to them, with no CC." : "Nobody to send to yet."}</div>
          {live.length > 0 && (
            <div style={{ marginTop:SP.md, borderRadius:R.lg, overflow:"hidden", border:`1px solid ${T.border}` }}>
              <div style={{ padding:"12px 14px", background:`linear-gradient(125deg, ${BRAND.navyDeep}, ${BRAND.navy})`, color:"#fff" }}>
                <div style={{ ...TYPE.label, color:BRAND.gold }}>What they receive</div>
                <div style={{ fontFamily:brandSerif(), fontSize:17, fontWeight:600, marginTop:4 }}>{rep.title}</div>
              </div>
              <div style={{ padding:"10px 14px", fontSize:12.5, color:T.textSoft, lineHeight:1.7, background:T.surface }}>
                <div>· The headline figures of the report</div>
                <div>· A link that opens the full report in the portal</div>
                <div style={{ color:T.muted, marginTop:4 }}>To {live.length} {live.length === 1 ? "person" : "people"} · {live.filter(r => r.seen_at).length} have already opened it</div>
              </div>
            </div>
          )}
        </Modal>
      )}
      {modal === "discard" && (
        <Modal T={T} icon={Trash2} width={420} isMobile={isMobile} zIndex={1350} onClose={() => setModal(null)} title="Discard this draft?"
          sub="It disappears from the list. Nothing was shared." footer={<><Button T={T} variant="ghost" onClick={() => setModal(null)}>Keep</Button><Button T={T} variant="danger" onClick={discard}>Discard</Button></>}>
          <div />
        </Modal>
      )}
    </div>, document.body);
}

/* Wave 2 note: Modal now renders through Dialog, portalled to <body> at z 1000; the viewer is z 1300, so its
   windows pass zIndex 1350 (they were hidden behind the viewer). */
/* ── New report ────────────────────────────────────────────────────────────── */
function NewReportModal({ T, session, supa, reports, onClose, onBuilt, isMobile, initialYm }) {
  const months = monthsUpToNow();
  const [ym, setYm] = useState(() => { if (initialYm && months.includes(initialYm)) return initialYm; const cur = ymNow(); const last = prevYm(cur); return months.includes(last) ? last : cur; });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const live = reports.filter(r => r.status !== "discarded");
  const has = (m, kind) => live.some(r => ymOf(r) === m && (!kind || r.kind === kind));
  const hasPublished = (m) => live.some(r => ymOf(r) === m && r.status === "published");
  const missingBefore = months.filter(m => m < ym && !hasPublished(m)).sort();
  const build = async () => {
    setBusy(true); setErr(null);
    try {
      const rows = await loadReportRows(p => supa(`/rest/v1/${p}`, {}, session.access_token));
      const now = new Date().toISOString();
      const make = async (m, kind) => {
        const per = periodOf(m), asAt = per.end < now ? per.end : now;
        const compare = await comparisonFor(supa, session.access_token, m);
        const figures = computeFigures(rows, { ym: m, asAt, builtAt: now, compare });
        const r = await supa("/rest/v1/board_reports", { method:"POST", headers:{ Prefer:"return=representation" }, body: JSON.stringify({
          period: `${m}-01`, title: kind === "reconstructed" ? `Baseline: ${per.label}` : `Monthly Board Report: ${per.label}`,
          kind, status: kind === "reconstructed" ? "published" : "draft", as_at: asAt, figures, calc_version: CALC_VERSION,
          ...(kind === "reconstructed" ? { published_by: session.user_id, published_at: now } : {}) }) }, session.access_token);
        return Array.isArray(r) ? r[0] : r;
      };
      for (const m of missingBefore) await make(m, "reconstructed");     // earlier month-ends first, so this one compares
      const rep = await make(ym, "monthly");
      supa("/rest/v1/activity_log", { method:"POST", headers:{ Prefer:"return=minimal" }, body: JSON.stringify({
        actor_id: session.user_id, actor_name: session.full_name || session.username, actor_role: session.role,
        action: "created", entity_type: "board_reports", entity_id: rep.id,
        summary: `Built the monthly report for ${periodOf(ym).label}${missingBefore.length ? ` (and rebuilt ${missingBefore.map(m => periodOf(m).short).join(", ")} as baselines)` : ""}`,
        details: { period: ym, baselines: missingBefore } }) }, session.access_token).catch(() => {});
      onBuilt(rep);
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  return (
    <Modal T={T} icon={FileBarChart} isMobile={isMobile} width={520} onClose={onClose} title="New monthly report"
      sub="Builds the month's figures from the portal's data. It stays a draft, seen only by the PMO, until you publish it."
      footer={<><Button T={T} variant="ghost" onClick={onClose}>Cancel</Button><Button T={T} variant="primary" icon={FileBarChart} loading={busy} disabled={busy} onClick={build}>Build report</Button></>}>
      <div style={{ ...TYPE.label, color:T.muted, marginBottom:6 }}>Month</div>
      {/* Wave 2: an even month strip; each tile says what the month already has. */}
      <div style={{ display:"grid", gap:6, gridTemplateColumns:"repeat(auto-fill, minmax(112px, 1fr))" }}>
        {months.map(m => {
          const on = m === ym, cur = m === ymNow();
          const st = hasPublished(m) && has(m, "monthly") ? ["Published", T.positive] : has(m, "monthly") ? ["Draft", T.warning || "#D89840"]
            : has(m, "reconstructed") ? ["Baseline", T.muted] : cur ? ["So far", T.blueBright] : ["No report", T.dim];
          return <button key={m} type="button" className="pmo-focusable" aria-pressed={on} onClick={() => setYm(m)} style={{ padding:"8px 10px", borderRadius:R.md, cursor:"pointer",
            textAlign:"left", border:`1px solid ${on ? T.gold : T.border}`, background: on ? `${T.gold}1F` : T.surfaceRaised,
            boxShadow: on ? `0 0 0 1px ${T.gold}` : "none", fontFamily:TYPE.body.fontFamily }}>
            <div style={{ fontSize:13, color:T.text, fontWeight: on ? 700 : 600 }}>{periodOf(m).short}</div>
            <div style={{ display:"flex", alignItems:"center", gap:5, marginTop:3, fontSize:10.5, fontWeight:700, color:T.textOf ? T.textOf(st[1]) : st[1] }}>
              <span style={{ width:6, height:6, borderRadius:"50%", background:st[1] }} />{st[0]}</div>
          </button>;
        })}
      </div>
      <div style={{ ...TYPE.bodySm, color:T.muted, marginTop:SP.md, lineHeight:1.6 }}>
        {ym === ymNow() ? "The month is still running: figures are as at today." : `Figures as at the end of ${periodOf(ym).label}, rebuilt from the Activity Log.`}
        {has(ym, "monthly") && <div style={{ color:T.textOf(T.warning || "#D89840") }}>A report for this month already exists; this builds another draft.</div>}
        {missingBefore.length > 0 && <div style={{ marginTop:6 }}>So that this report can compare with earlier months, {missingBefore.map(m => periodOf(m).label).join(" and ")} will also be rebuilt from the Activity Log as {missingBefore.length === 1 ? "a baseline" : "baselines"} (marked "reconstructed", never shared).</div>}
      </div>
      {err && <div style={{ color:T.textOf(T.danger), fontSize:12.5, marginTop:SP.md }}>{err}</div>}
    </Modal>
  );
}

/* ── The page ──────────────────────────────────────────────────────────────── */
export function BoardReportsPage({ T, session, supa, isCompact, initialReport = null, onInitialOpened }) {
  const isPMO = session.role === "pmo";
  const [reports, setReports] = useState(null);
  const [recips, setRecips] = useState([]);
  const [err, setErr] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [building, setBuilding] = useState(false);
  const [full, setFull] = useState(null);           // the open report, with figures

  const load = useCallback(async () => {
    try {
      const [r, x] = await Promise.all([
        supa("/rest/v1/board_reports?select=id,title,period,kind,status,as_at,note,published_at,created_at&order=period.desc,created_at.desc", {}, session.access_token),
        supa(`/rest/v1/board_report_recipients?select=report_id,user_id,removed,seen_at,emailed_at${isPMO ? "" : `&user_id=eq.${session.user_id}`}`, {}, session.access_token),
      ]);
      setReports((r || []).filter(x => x.status !== "discarded")); setRecips(x || []); setErr(null);
    } catch (e) { setErr(e.message); setReports([]); }
  }, [supa, session, isPMO]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (initialReport && reports) { setOpenId(initialReport); onInitialOpened?.(); }
  }, [initialReport, reports]);   // eslint-disable-line react-hooks/exhaustive-deps

  // The open report (its comparison is frozen inside its figures).
  useEffect(() => {
    if (!openId) { setFull(null); return; }
    let on = true;
    (async () => {
      const r = await supa(`/rest/v1/board_reports?id=eq.${openId}&select=*`, {}, session.access_token).catch(() => []);
      const rep = r?.[0]; if (!on) return;
      if (!rep) { setOpenId(null); return; }
      setFull(rep);
    })();
    return () => { on = false; };
  }, [openId, reports, supa, session.access_token]);

  const recOf = (id) => recips.filter(x => x.report_id === id);
  const shown = (reports || []).filter(r => isPMO || r.status === "published");
  // Wave 2 shelf: the latest monthly report as a large card, then the FY's twelve months as tiles.
  const latest = shown.find(r => r.kind !== "reconstructed") || null;
  const latestRc = latest ? recOf(latest.id).filter(x => !x.removed) : [];
  const fyStart = (() => { const [y, m] = ymNow().split("-").map(Number); return m >= 7 ? y : y - 1; })();
  const fyMonths = Array.from({ length: 12 }, (_, i) => { const m = ((6 + i) % 12) + 1, y = fyStart + (i >= 6 ? 1 : 0); return `${y}-${String(m).padStart(2, "0")}`; });
  const fyLabel = `FY ${String(fyStart).slice(2)}-${String(fyStart + 1).slice(2)}`;
  const [buildYm, setBuildYm] = useState(null);
  const tagOf = (r) => r.kind === "reconstructed" ? ["Baseline · reconstructed", T.muted] : r.status === "draft" ? ["Draft", "#D89840"] : ["Published", T.positive];
  const drafts = shown.filter(r => r.status === "draft").length;
  const published = shown.filter(r => r.status === "published" && r.kind !== "reconstructed").length;
  const heroTitle = !reports ? "Loading the reports…" : !latest ? (isPMO ? "No monthly report built yet" : "No reports shared with you yet")
    : `${tagOf(latest)[0] === "Draft" ? "Draft" : "Latest"}: ${latest.title.replace(/^Monthly Board Report:\s*/, "")}`;
  const heroSub = isPMO
    ? `${published} published · ${drafts} draft${drafts === 1 ? "" : "s"}${latest && latest.status === "published" ? ` · latest shared with ${latestRc.length}, opened by ${latestRc.filter(x => x.seen_at).length}` : ""}`
    : `${shown.length} report${shown.length === 1 ? "" : "s"} the PMO has shared with you`;

  // Mini navy cover with gold arcs (the report's own cover in small).
  const Cover = ({ r, size = 1 }) => {
    const per = periodOf(ymOf(r));
    return (
      <div aria-hidden="true" data-br-cover="" style={{ position:"relative", overflow:"hidden", isolation:"isolate", flexShrink:0, width:120 * size, height:156 * size, borderRadius:R.md,
        background:`linear-gradient(150deg, ${BRAND.navyDeep} 0%, ${BRAND.navy} 60%, #23306B 100%)`, boxShadow:"0 10px 28px rgba(3,8,16,.35)",
        border:"1px solid rgba(255,255,255,.1)", color:"#fff", padding:10 * size, display:"flex", flexDirection:"column", justifyContent:"flex-end" }}>
        <svg width={140 * size} height={140 * size} viewBox="0 0 140 140" style={{ position:"absolute", right:-50 * size, top:-46 * size, zIndex:-1, opacity:.7 }}>
          {[62, 48, 34].map((rr, i) => <circle key={rr} cx="70" cy="70" r={rr} fill="none" stroke={BRAND.gold} strokeOpacity={0.55 - i * 0.12} strokeWidth="1.4" />)}
        </svg>
        <div style={{ fontSize:8.5 * size, letterSpacing:".14em", textTransform:"uppercase", color:BRAND.gold, fontWeight:700 }}>{r.kind === "reconstructed" ? "Baseline" : "Board report"}</div>
        <div style={{ fontFamily:brandSerif(), fontSize:17 * size, fontWeight:600, lineHeight:1.1, marginTop:3 }}>{per.label.split(" ")[0]}</div>
        <div style={{ fontSize:10 * size, opacity:.75 }}>{per.label.split(" ")[1]}</div>
      </div>
    );
  };

  return (
    <div style={{ flex:1, display:"flex", flexDirection:"column", minHeight:0, overflow:"auto", background:T.pageFill }} className="pmo-scroll">
      <div style={{ padding: isCompact ? SP.lg : `${SP.xl}px ${SP.xxl}px`, maxWidth:1100, width:"100%", boxSizing:"border-box", margin:"0 auto", display:"flex", flexDirection:"column", gap:SP.lg }}>
        {/* The page title lives in the top bar (PAGE_TITLES.reports). */}
        <PageHero T={T} data-reports-hero kicker={`Monthly Report · ${fyLabel}`} icon={FileBarChart} title={heroTitle} sub={heroSub}
          actions={canEditPmo(session) && <GoldButton T={T} icon={Plus} onClick={() => { setBuildYm(null); setBuilding(true); }}>New report</GoldButton>} />
        {err && <div style={{ color:T.textOf(T.danger), fontSize:13 }}>{err}</div>}
        {reports === null ? <div style={{ color:T.muted, fontSize:13 }}>Loading…</div> : shown.length === 0 ? (
          <div style={{ border:`1px dashed ${T.border}`, borderRadius:R.lg, background:T.surface }}>
            {isPMO
              ? <EmptyState T={T} icon={FileBarChart} tone={BRAND.blue} title="No reports yet"
                  message="Build the first monthly report: the figures are worked out from the portal, you check them, then publish to the people you choose."
                  action={canEditPmo(session) ? <Button T={T} variant="primary" icon={Plus} onClick={() => setBuilding(true)}>New report</Button> : null} />
              : <EmptyState T={T} icon={FileBarChart} tone={BRAND.blue} title="No reports shared with you yet"
                  message="When the PMO publishes a monthly report to you, it appears here and you get a notification." />}
          </div>
        ) : (<>
          {latest && (() => {
            const tag = tagOf(latest), mine = !isPMO && latestRc.find(x => x.user_id === session.user_id);
            return (
              <button type="button" data-report-card={latest.id} className="pmo-focusable pmo-btn pmo-lift" onClick={() => setOpenId(latest.id)}
                style={{ display:"flex", alignItems:"center", gap: isCompact ? SP.md : SP.xl, textAlign:"left", padding: isCompact ? SP.md : SP.lg, borderRadius:R.xl,
                  cursor:"pointer", background:T.surface, border:`1px solid ${mine && !mine.seen_at ? `${BRAND.gold}AA` : T.border}`, boxShadow:T.shadow, color:T.text,
                  fontFamily:TYPE.body.fontFamily }}>
                <Cover r={latest} size={isCompact ? 0.72 : 1} />
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
                    <span style={{ ...TYPE.label, color:T.muted }}>Latest report</span>
                    <span style={{ fontSize:11, fontWeight:700, padding:"2px 9px", borderRadius:R.pill, background:`${tag[1]}1F`, color:T.textOf ? T.textOf(tag[1]) : tag[1] }}>{tag[0]}</span>
                    {mine && !mine.seen_at && <span style={{ fontSize:11, fontWeight:700, color:"#0D1929", background:BRAND.gold, borderRadius:R.pill, padding:"2px 9px" }}>New</span>}
                  </div>
                  <div style={{ fontFamily:brandSerif(), fontSize: isCompact ? 19 : 24, fontWeight:600, lineHeight:1.2, marginTop:6 }}>{latest.title}</div>
                  <div style={{ ...TYPE.caption, color:T.muted, marginTop:6 }}>
                    Figures as at {fmtDay(latest.as_at)}{latest.published_at ? ` · published ${fmtDay(latest.published_at)}` : " · not shared yet"}
                  </div>
                  {isPMO && latest.status === "published" && latestRc.length > 0 && (
                    <div style={{ display:"flex", alignItems:"center", gap:8, marginTop:10, flexWrap:"wrap" }}>
                      <span style={{ display:"inline-flex" }}>
                        {latestRc.slice(0, 8).map((x, i) => <span key={x.user_id} title={x.seen_at ? `Opened ${fmtDay(x.seen_at)}` : "Not opened yet"}
                          style={{ width:20, height:20, borderRadius:"50%", marginLeft: i ? -6 : 0, border:`2px solid ${T.surface}`,
                            background: x.seen_at ? T.positive : T.surfaceRaised, boxShadow:`inset 0 0 0 1.5px ${x.seen_at ? T.positive : T.borderStrong || T.border}` }} />)}
                      </span>
                      <span style={{ ...TYPE.caption, color:T.muted }}>shared with {latestRc.length} · opened by {latestRc.filter(x => x.seen_at).length}</span>
                    </div>
                  )}
                  {latest.note && <div style={{ ...TYPE.bodySm, color:T.textSoft, marginTop:8, display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }}>{latest.note}</div>}
                </div>
                {!isCompact && <span style={{ display:"inline-flex", alignItems:"center", gap:6, ...TYPE.caption, fontWeight:700, color:T.textOf ? T.textOf(BRAND.blue) : BRAND.blue }}><Eye size={15} /> Open</span>}
              </button>
            );
          })()}

          {/* The fiscal year's twelve months: what each already has */}
          <div>
            <div style={{ ...TYPE.label, color:T.muted, marginBottom:8 }}>{fyLabel} · month by month</div>
            <div data-reports-months style={{ display:"grid", gap:SP.sm, gridTemplateColumns: isCompact ? "repeat(3, minmax(0,1fr))" : "repeat(6, minmax(0,1fr))" }}>
              {fyMonths.map(m => {
                const here = shown.filter(r => ymOf(r) === m);
                const r = here.find(x => x.kind !== "reconstructed" && x.status === "published") || here.find(x => x.kind !== "reconstructed") || here[0];
                const future = m > ymNow(), canBuild = canEditPmo(session) && !r && !future && m >= FIRST_YM;
                const st = r ? tagOf(r) : future ? ["Upcoming", T.dim] : canBuild ? ["+ Build", T.gold] : ["No report", T.dim];
                const per = periodOf(m);
                const click = r ? () => setOpenId(r.id) : canBuild ? () => { setBuildYm(m); setBuilding(true); } : null;
                return (
                  <button key={m} type="button" disabled={!click} onClick={click || undefined} className="pmo-focusable pmo-btn"
                    title={r ? r.title : canBuild ? `Build the report for ${per.label}` : per.label}
                    style={{ textAlign:"left", padding:"10px 12px", borderRadius:R.md, cursor: click ? "pointer" : "default", fontFamily:TYPE.body.fontFamily,
                      background: r ? T.surface : "transparent", border:`1px ${r ? "solid" : "dashed"} ${r && r.status === "published" && r.kind !== "reconstructed" ? `${T.positive}55` : T.border}`,
                      opacity: future ? 0.55 : 1, minWidth:0 }}>
                    <div style={{ fontFamily:brandSerif(), fontSize:15, fontWeight:600, color:T.text }}>{per.short.split(" ")[0]}</div>
                    <div style={{ ...TYPE.caption, color:T.dim }}>{per.short.split(" ")[1]}</div>
                    <div style={{ display:"flex", alignItems:"center", gap:5, marginTop:6, fontSize:10.5, fontWeight:700, color: st[1] === T.gold ? (T.mode === "light" ? T.goldDeep : T.gold) : (T.textOf ? T.textOf(st[1]) : st[1]),
                      whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                      {r && <span style={{ width:6, height:6, borderRadius:"50%", background:st[1], flexShrink:0 }} />}{r && r.kind === "reconstructed" ? "Baseline" : st[0]}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div style={{ ...TYPE.label, color:T.muted, marginBottom:8 }}>All reports</div>
          <div style={{ display:"grid", gap:SP.sm }}>
            {shown.map(r => {
              const rc = recOf(r.id).filter(x => !x.removed);
              const mine = !isPMO && rc.find(x => x.user_id === session.user_id);
              const tag = tagOf(r);
              return (
                <button key={r.id} data-report={r.id} type="button" className="pmo-focusable pmo-btn" onClick={() => setOpenId(r.id)}
                  style={{ display:"flex", alignItems:"center", gap:SP.md, textAlign:"left", padding:`${SP.md}px ${SP.lg}px`, borderRadius:R.lg, cursor:"pointer",
                    background:T.surface, border:`1px solid ${mine && !mine.seen_at ? `${BRAND.gold}AA` : T.border}`, boxShadow:T.shadow, color:T.text }}>
                  <div style={{ width:38, height:38, borderRadius:R.md, background: r.kind === "reconstructed" ? `${T.muted}22` : `${BRAND.blue}22`,
                    display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                    {r.kind === "reconstructed" ? <History size={17} color={T.muted} /> : <FileBarChart size={17} color={T.textOf(BRAND.blue)} />}
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:14, fontWeight:700 }}>{r.title}</div>
                    <div style={{ ...TYPE.caption, color:T.muted, marginTop:2 }}>
                      <span style={{ color:tag[1], fontWeight:700 }}>{tag[0]}</span> · figures as at {fmtDay(r.as_at)}
                      {r.published_at && r.kind !== "reconstructed" ? ` · published ${fmtDay(r.published_at)}` : ""}
                      {isPMO && r.kind !== "reconstructed" && r.status === "published" ? ` · shared with ${rc.length}, opened by ${rc.filter(x => x.seen_at).length}` : ""}
                    </div>
                  </div>
                  {mine && !mine.seen_at && <span style={{ fontSize:11, fontWeight:700, color:"#0D1929", background:BRAND.gold, borderRadius:R.pill, padding:"3px 9px" }}>New</span>}
                  <Eye size={16} color={T.muted} />
                </button>
              );
            })}
          </div>
          </div>
        </>)}
      </div>
      {building && <NewReportModal T={T} session={session} supa={supa} reports={reports || []} isMobile={isCompact} initialYm={buildYm}
        onClose={() => setBuilding(false)} onBuilt={(rep) => { setBuilding(false); load().then(() => setOpenId(rep.id)); }} />}
      {openId && full && (
        <ReportViewer T={T} session={session} supa={supa} rep={full} recipients={recOf(full.id)} isMobile={isCompact}
          onClose={() => setOpenId(null)} onChanged={load} />
      )}
    </div>
  );
}

/* ── Sign-in pop-up for recipients ─────────────────────────────────────────── */
export async function loadUnseenReports(supa, session) {
  const r = await supa(`/rest/v1/board_report_recipients?user_id=eq.${session.user_id}&removed=is.false&seen_at=is.null&select=report_id`, {}, session.access_token).catch(() => []);
  const ids = (r || []).map(x => x.report_id);
  if (!ids.length) return [];
  const reps = await supa(`/rest/v1/board_reports?id=in.(${ids.join(",")})&status=eq.published&select=id,title,as_at,published_at&order=published_at.desc`, {}, session.access_token).catch(() => []);
  return reps || [];
}
export function BoardReportPopup({ T, reports, onOpen, onLater, isMobile }) {
  if (!reports?.length) return null;
  const r = reports[0];
  return (
    <Modal T={T} icon={FileBarChart} width={460} isMobile={isMobile} onClose={onLater} title="New monthly report"
      sub="The PMO has shared a report with you."
      footer={<><Button T={T} variant="ghost" onClick={onLater}>Later</Button><Button T={T} variant="primary" icon={Eye} onClick={() => onOpen(r.id)}>Open report</Button></>}>
      <div style={{ fontSize:15, fontWeight:700, color:T.text }}>{r.title}</div>
      <div style={{ ...TYPE.bodySm, color:T.muted, marginTop:4 }}>Figures as at {fmtDay(r.as_at)}{reports.length > 1 ? ` · and ${reports.length - 1} more` : ""}</div>
    </Modal>
  );
}
