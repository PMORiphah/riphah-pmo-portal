// ─────────────────────────────────────────────────────────────────────────────
//  PMO PORTAL — WAVE 2 DESIGN-SYSTEM BLOCKS (Dec 2026)
// ─────────────────────────────────────────────────────────────────────────────
//  Shared pieces from the visual audit (REPORT 3.2): PageHero, KpiGrid + KCard,
//  DataTable blocks (NameCell, Caption, MoneyBar, StageDots, RowActions,
//  PhoneCards), ChartCard + chart helpers, toasts and DateField. Dialog lives in
//  ui.jsx (Modal delegates to it) and is re-exported here.
//
//  Rules: read theme tokens (T.*, BRAND via T.gold/T.navy…), never invent colours;
//  transform/opacity motion only, calm under prefers-reduced-motion; never drop
//  or rename a caller's data-* attributes (they are passed through).
// ─────────────────────────────────────────────────────────────────────────────
import { useState, useEffect, useRef, useCallback, createContext, useContext } from "react";
import { createRoot } from "react-dom/client";
import { createPortal } from "react-dom";
import { TYPE, SP, R, MOTION, FONT, BRAND, DATA, STAGE_META, STAGE_ORDER, heroTokens, DK, STEP } from "./theme.js";
import { CountUp, useViewport, dataProps, Dialog, Modal, Button } from "./ui.jsx";
import { brandSerif } from "./brandSerif.js";

export { Dialog, Modal };

// ─── GLOBAL CSS (once) ───────────────────────────────────────────────────────
let cssDone = false;
function injectDsCss() {
  if (cssDone || typeof document === "undefined") return;
  cssDone = true;
  const s = document.createElement("style");
  s.setAttribute("data-pmo-ds", "");
  s.textContent = `
  @keyframes dsRise { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:none; } }
  @keyframes dsGrowX { from { transform:scaleX(0); } to { transform:scaleX(1); } }
  @keyframes dsBreathe { 0%,100% { opacity:.55; } 50% { opacity:1; } }
  @keyframes dsDrain { from { transform:scaleX(1); } to { transform:scaleX(0); } }
  @keyframes dsToastIn { from { opacity:0; transform:translateY(12px) scale(.98); } to { opacity:1; transform:none; } }
  .ds-rise { animation: dsRise .62s cubic-bezier(.2,.7,.2,1) both; }
  .ds-grow { transform-origin:left center; animation: dsGrowX 1s cubic-bezier(.16,1,.3,1) both; }
  .ds-breathe { animation: dsBreathe 3.2s ease-in-out infinite; }
  .ds-kcard { transition: transform ${MOTION.fast}, box-shadow ${MOTION.fast}, border-color ${MOTION.fast}; }
  .ds-kcard[data-click]:hover { transform: translateY(-2px); }
  .ds-kcard .ds-kedit { opacity:0; transition: opacity ${MOTION.fast}; }
  .ds-kcard:hover .ds-kedit, .ds-kcard:focus-within .ds-kedit { opacity:1; }
  @media (hover:none) { .ds-kcard .ds-kedit { opacity:1; } }
  /* DataTable rows: opaque background, hover = 1 px lift + gold left edge + actions revealed */
  .ds-table { width:100%; border-collapse:separate; border-spacing:0; }
  .ds-table > thead > tr > th { position:sticky; top:0; z-index:3; }
  .ds-tr > td { background: var(--ds-row); transition: background ${MOTION.fast}, box-shadow ${MOTION.fast}; }
  .ds-tr:nth-child(even) > td { background: var(--ds-row-alt); }
  .ds-tr { transition: transform ${MOTION.fast}; }
  .ds-tr:hover, .ds-tr:focus-within { transform: translateY(-1px); }
  .ds-tr:hover > td, .ds-tr:focus-within > td { background: var(--ds-row-hover); }
  .ds-tr:hover > td:first-child, .ds-tr:focus-within > td:first-child { box-shadow: inset 2px 0 0 var(--ds-gold); }
  .ds-tr[data-click] { cursor:pointer; }
  .ds-act { opacity:.0; transition: opacity ${MOTION.fast}; }
  .ds-tr:hover .ds-act, .ds-tr:focus-within .ds-act, .ds-act:focus-within { opacity:1; }
  @media (hover:none) { .ds-act { opacity:1; } }
  .ds-sticky-r { position:sticky; right:0; z-index:2; }
  .ds-table > thead > tr > th.ds-sticky-r { z-index:4; }
  .ds-bin { color: var(--ds-muted); }
  .ds-bin:hover, .ds-bin:focus-visible { color: var(--ds-danger); }
  .ds-pcard { transition: transform ${MOTION.fast}, border-color ${MOTION.fast}; }
  .ds-pcard[data-click]:active { transform: scale(.99); }
  .ds-toast { animation: dsToastIn .26s cubic-bezier(.16,1,.3,1) both; }
  .ds-toast .ds-drain { transform-origin:left center; animation-name: dsDrain; animation-timing-function: linear; animation-fill-mode: forwards; }
  .ds-toast:hover .ds-drain { animation-play-state: paused; }
  .ds-date:focus-within { box-shadow: 0 0 0 3px var(--ds-ring); border-color: var(--ds-focus) !important; }
  .ds-chip { transition: background ${MOTION.fast}, border-color ${MOTION.fast}, color ${MOTION.fast}; }
  @media (prefers-reduced-motion: reduce) {
    .ds-rise,.ds-grow,.ds-breathe,.ds-toast { animation:none !important; }
    .ds-tr:hover, .ds-tr:focus-within, .ds-kcard[data-click]:hover { transform:none; }
    .ds-toast .ds-drain { animation:none !important; }
  }`;
  document.head.appendChild(s);
}

// ─── SMALL HELPERS ───────────────────────────────────────────────────────────
const inLight = (T) => T && T.mode === "light";
/** Gold that reads as text: goldDeep on pale backgrounds (light tokens, REPORT 3.2 #11). */
// In light mode small gold text needs a deeper ink than goldDeep (#B8842E is 3.3:1 on white): #8A6217 is about 5:1.
// A theme may set its own goldInk, or its own goldDeep, which wins.
const GOLD_INK = "#8A6217";
export const goldText = (T) => (inLight(T)
  ? (T.goldInk || (T.goldDeep && T.goldDeep !== BRAND.goldDeep ? T.goldDeep : GOLD_INK))
  : (T.gold || BRAND.gold));
/** Text colour for a data hue on the current surface. */
export const hueText = (T, c) => (T && T.textOf ? T.textOf(c) : c);
/** Selection ring: T.text in light (blue rings vanish on white), accent in dark. */
export const selectionRing = (T, c) => `0 0 0 2px ${inLight(T) ? T.text : (c || T.blueBright)}`;
/** Light-tinted banner (12%) instead of a navy slab inside a white section. */
export const tintBanner = (T, c) => ({ background: `${c}${inLight(T) ? "1F" : "1A"}`, border: `1px solid ${c}${inLight(T) ? "40" : "33"}`, borderRadius: R.md });

/** Money in millions, em dash for nothing (never "0.0M"). */
export const fmtM = (v, { digits = 1, prefix = "" } = {}) => {
  const n = Number(v);
  if (v === null || v === undefined || v === "" || !isFinite(n) || n === 0) return "—";
  const a = Math.abs(n);
  // Same rounding as App.jsx's fmtM (toLocaleString, not toFixed): 14,350,000 = "14.4M" everywhere.
  const loc = (x, d) => x.toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d });
  const s = a >= 1e6 ? `${loc(n / 1e6, digits)}M` : a >= 1e3 ? `${loc(n / 1e3, 0)}K` : `${Math.round(n)}`;
  return prefix + s;
};
/** Full rupees with separators, em dash for nothing. */
export const fmtPKR = (v) => {
  const n = Number(v);
  if (v === null || v === undefined || v === "" || !isFinite(n) || n === 0) return "—";
  return "PKR " + Math.round(n).toLocaleString("en-US");
};

// ─── KPI GRID (moved from App.jsx, Wave 1) ───────────────────────────────────
// Fits as many columns as the width allows (min card width `min`), then
// balances the rows so no card is left alone on the last one. Phones (< 520 px
// of grid) get two columns; an odd last card spans both.
export function KpiGrid({ children, min = 150, gap = SP.sm, style, ...rest }) {
  const items = (Array.isArray(children) ? children.flat() : [children]).filter(Boolean);
  const n = items.length;
  const [w, setW] = useState(0);
  const ro = useRef(null);
  const ref = useCallback((el) => {
    ro.current?.disconnect(); ro.current = null;
    if (!el) return;
    setW(el.getBoundingClientRect().width);
    if (typeof ResizeObserver !== "undefined") {
      ro.current = new ResizeObserver(([e]) => setW(e.contentRect.width));
      ro.current.observe(el);
    }
  }, []);
  let cols = 0;
  if (w > 0) {
    if (w < 520) cols = Math.min(2, n);
    else {
      const fit = Math.max(1, Math.min(n, Math.floor((w + gap) / (min + gap))));
      cols = Math.ceil(n / Math.ceil(n / fit));
      while (cols > 2 && n % cols === 1) cols--;
    }
  }
  const spanLast = cols > 1 && n % cols === 1;
  return (
    <div ref={ref} {...rest} style={{ display:"grid", gap,
      gridTemplateColumns: cols ? `repeat(${cols}, minmax(0,1fr))` : `repeat(auto-fill, minmax(min(${min}px, 100%), 1fr))`,
      ...style }}>
      {items.map((c, i) => spanLast && i === n - 1
        ? <div key={c.key ?? "last"} style={{ gridColumn:"1 / -1", display:"grid", minWidth:0 }}>{c}</div>
        : c)}
    </div>
  );
}

// ─── MICRO-VISUALS ───────────────────────────────────────────────────────────
/** Thin meter. `parts` = number 0..1 or [{v:0..1, c}] (stacked). */
export function Meter({ T, parts, color, height = 4, track, delay = 0 }) {
  injectDsCss();
  const list = Array.isArray(parts) ? parts : [{ v: parts, c: color }];
  return (
    <div aria-hidden="true" style={{ display:"flex", height, borderRadius:R.pill, overflow:"hidden",
      background: track || (T.mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(16,42,71,0.08)") }}>
      {list.map((p, i) => {
        const v = Math.max(0, Math.min(1, Number(p.v) || 0));
        return v > 0 ? <div key={i} className="ds-grow" style={{ width:`${v * 100}%`, background:p.c || color || T.info,
          animationDelay:`${delay + i * 120}ms` }} /> : null;
      })}
    </div>
  );
}

/** Tiny sparkline (svg, no recharts). */
export function Spark({ T, points, color, height = 24, width = 96 }) {
  const pts = (points || []).map(Number).filter(isFinite);
  if (pts.length < 2) return null;
  const mn = Math.min(...pts), mx = Math.max(...pts), span = mx - mn || 1;
  const d = pts.map((v, i) => `${i ? "L" : "M"}${(i / (pts.length - 1)) * width},${height - 2 - ((v - mn) / span) * (height - 4)}`).join(" ");
  const c = color || T.info;
  return (
    <svg aria-hidden="true" width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ display:"block" }}>
      <path d={`${d} L${width},${height} L0,${height} Z`} fill={c} opacity="0.14" />
      <path d={d} fill="none" stroke={c} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// ─── KPI CARD v2 ─────────────────────────────────────────────────────────────
// Label on its own line (2 lines allowed, never clipped), icon tile, tabular
// figure with count-up, one sub-line, coloured edge and exactly one micro-visual
// (`meter` | `spark` | `ring` node). `onEdit` shows a hover-only pencil.
// `onDark` styles it as glass for a navy band (PageHero uses that).
export function KCard({ T, label, value, sub, icon:Icon, color, meter, spark, visual, onClick, onEdit, editTitle = "Edit",
  onDark: onDarkProp, compact = false, index = 0, selected = false, countUp = true, ...rest }) {
  injectDsCss();
  const ink = useHeroInk();
  const onDark = onDarkProp ?? (ink ? ink.onDark : false);
  const c = color || T.blueBright;
  const fg = onDark ? "#FFFFFF" : T.text;
  const fgMuted = onDark ? "rgba(255,255,255,0.72)" : T.muted;
  const isNum = typeof value === "number" || (typeof value === "string" && /^-?[\d,.]/.test(value));
  const shown = value === null || value === undefined || value === "" ? "—" : (countUp && isNum ? <CountUp value={String(value)} /> : value);
  const Tag = onClick ? "button" : "div";
  return (
    <Tag {...dataProps(rest)} type={onClick ? "button" : undefined} onClick={onClick}
      data-click={onClick ? "" : undefined} aria-pressed={onClick ? !!selected : undefined}
      className={`ds-kcard ds-rise${onClick ? " pmo-focusable" : ""}`}
      style={{ position:"relative", textAlign:"left", minWidth:0, overflow:"hidden", font:"inherit", color:fg,
        display:"flex", flexDirection:"column", gap: compact ? 4 : 6,
        padding: compact ? "10px 12px" : "14px 16px", borderRadius:R.lg, cursor: onClick ? "pointer" : "default",
        background: onDark ? "rgba(255,255,255,0.06)" : T.surface,
        border:`1px solid ${selected ? c : onDark ? "rgba(255,255,255,0.12)" : T.border}`,
        boxShadow: selected ? selectionRing(T, c) : onDark ? "none" : T.shadowSm,
        backdropFilter: onDark ? "blur(6px)" : undefined, WebkitBackdropFilter: onDark ? "blur(6px)" : undefined,
        animationDelay:`${index * 70}ms` }}>
      <span aria-hidden="true" style={{ position:"absolute", left:0, top:10, bottom:10, width:3, borderRadius:R.pill, background:c, opacity:0.9 }} />
      <div style={{ display:"flex", alignItems:"flex-start", gap:8, minWidth:0 }}>
        {Icon && <span aria-hidden="true" style={{ width: compact ? 24 : 28, height: compact ? 24 : 28, flexShrink:0, borderRadius:R.sm,
          display:"flex", alignItems:"center", justifyContent:"center", background:`${c}${onDark ? "33" : "1F"}` }}>
          <Icon size={compact ? 13 : 15} color={onDark ? c : hueText(T, c)} strokeWidth={2} /></span>}
        <span style={{ ...TYPE.label, color:fgMuted, flex:1, minWidth:0, lineHeight:1.35, paddingTop: Icon ? 2 : 0,
          display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden", overflowWrap:"anywhere",
          paddingRight: onEdit ? 22 : 0 }}>{label}</span>
      </div>
      <div style={{ fontFamily:FONT.body, fontSize: compact ? 20 : 24, fontWeight:700, lineHeight:1.1, letterSpacing:"-0.015em",
        fontVariantNumeric:"tabular-nums", color:fg, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{shown}</div>
      {sub && <div style={{ ...TYPE.caption, color:fgMuted, lineHeight:1.35 }}>{sub}</div>}
      {visual || (meter !== undefined && meter !== null ? <Meter T={T} parts={meter} color={c} delay={index * 70}
        track={onDark ? "rgba(255,255,255,0.12)" : undefined} />
        : spark ? <Spark T={T} points={spark} color={c} /> : null)}
      {onEdit && <span className="ds-kedit" style={{ position:"absolute", top:8, right:8 }}>
        <span role="button" tabIndex={0} title={editTitle} aria-label={editTitle}
          onClick={(e) => { e.stopPropagation(); onEdit(); }}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); onEdit(); } }}
          className="pmo-focusable" style={{ display:"inline-flex", width:24, height:24, alignItems:"center", justifyContent:"center",
            borderRadius:R.sm, color:fgMuted, background: onDark ? "rgba(255,255,255,0.1)" : T.surfaceRaised, cursor:"pointer" }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
        </span></span>}
    </Tag>
  );
}

// Hero ink: PageHero tells what sits inside it (cards, switches, page buttons)
// whether its band is dark or pale (a theme may paint it pale, e.g. Margalla,
// Drawing Office), and which text colours to use, so nothing goes white on white.
const HeroInk = createContext(null);
/** { onDark, fg, fgSoft, panel, panelBorder } inside a PageHero, else null. */
export const useHeroInk = () => useContext(HeroInk);
const INK_DEFAULT = { onDark:true, fg:"#FFFFFF", fgSoft:"rgba(255,255,255,0.74)", panel:"rgba(255,255,255,0.05)", panelBorder:"rgba(255,255,255,0.10)" };
/** Render prop for content handed to a PageHero by the page: {ink => …}. */
export function WithHeroInk({ children }) { return children(useHeroInk() || INK_DEFAULT); }
/** Ghost button colours on the hero band (white glass on navy, ink-tinted on a pale themed hero). */
export const heroGhost = (ink = INK_DEFAULT) => ink.onDark
  ? { background:"rgba(255,255,255,0.08)", color:ink.fg, borderColor:"rgba(255,255,255,0.18)" }
  : { background:`${ink.fg}0F`, color:ink.fg, borderColor:`${ink.fg}33` };

// ─── PAGE HERO ───────────────────────────────────────────────────────────────
// Navy band in both modes (light Original: navy-to-indigo with a 1 px gold top
// rule; optional themes use their own hero tokens). Kicker in gold small caps,
// one Fraunces sentence, a sub-line of facts, slots for switches/actions and up
// to four KPI cards (array of KCard props, or any nodes via `children`).
export function PageHero({ T, kicker, icon:Icon, title, sub, switches, actions, kpis, children, compact: compactProp, art = true, ...rest }) {
  injectDsCss();
  const vp = useViewport();
  const compact = compactProp ?? vp.isMobile;
  const H = heroTokens(T);
  const navyLight = H !== T;            // the Original light mode
  const bg = navyLight
    ? `linear-gradient(90deg, rgba(224,169,74,0) 0%, ${BRAND.gold} 18%, ${BRAND.gold} 82%, rgba(224,169,74,0) 100%) top / 100% 1px no-repeat, `
      + `radial-gradient(720px 260px at 100% 0%, rgba(224,169,74,0.16), transparent 62%), `
      + `linear-gradient(125deg, ${BRAND.navyDeep} 0%, ${BRAND.navy} 52%, #23306B 100%)`
    : (H.hero || `linear-gradient(135deg, ${BRAND.navy}, ${BRAND.navyDeep})`);
  const fg = H.heroFg || "#FFFFFF", fgSoft = H.heroFgSoft || "rgba(255,255,255,0.74)";
  const accent = H.heroAccent || BRAND.gold;
  const list = (kpis || []).filter(Boolean).slice(0, 4);
  // A theme may paint the hero pale with dark text (Margalla): the cards then drop the glass-on-navy
  // look, or their white figures vanish. Read it from the hero's own text colour (a card prop still wins).
  const kOnDark = (() => {
    const m = /^#([0-9a-f]{6})$/i.exec(String(fg));
    if (!m) return true;
    const n = parseInt(m[1], 16);
    return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 140;
  })();
  const ink = { onDark:kOnDark, fg, fgSoft, panel: kOnDark ? "rgba(255,255,255,0.05)" : `${fg}0D`,
    panelBorder: kOnDark ? "rgba(255,255,255,0.10)" : `${fg}1F` };
  // Switches and actions together are wide: on a desktop they get their own row
  // under the sub-line (switches left, actions right) instead of squeezing the title.
  const splitRow = !compact && switches && actions;
  return (
    <HeroInk.Provider value={ink}>
    <section {...dataProps(rest)} data-page-hero="" className="ds-rise" style={{ position:"relative", overflow:"hidden", isolation:"isolate",
      borderRadius:R.xl, padding: compact ? `${SP.lg}px ${SP.lg}px` : `${SP.xl}px ${SP.xxl}px`,
      background:bg, border:`1px solid ${H.heroBorder || "rgba(255,255,255,0.08)"}`, boxShadow:H.shadow || T.shadow, color:fg }}>
      {art && <svg aria-hidden="true" width="360" height="360" viewBox="0 0 360 360" style={{ position:"absolute", right:-110, top:-140, opacity:0.32, zIndex:-1, pointerEvents:"none" }}>
        {[170, 132, 94].map((r, i) => <circle key={r} className="ds-breathe" cx="180" cy="180" r={r} fill="none" stroke={accent}
          strokeOpacity={0.5 - i * 0.12} strokeDasharray={i === 1 ? "4 8" : "none"} style={{ animationDuration:`${3.2 + i}s` }} />)}
      </svg>}
      <div style={{ display:"flex", flexWrap:"wrap", alignItems:"flex-end", justifyContent:"space-between", gap:SP.md }}>
        <div style={{ minWidth:0, flex:"1 1 320px" }}>
          {kicker && <div style={{ display:"flex", alignItems:"center", gap:7, ...TYPE.label, letterSpacing:"0.12em", color:accent }}>
            {Icon && <Icon size={13} strokeWidth={2.2} />}<span>{kicker}</span></div>}
          {title && <h2 style={{ margin:`${kicker ? 6 : 0}px 0 0`, fontFamily:brandSerif(), fontWeight:600,
            fontSize: compact ? 21 : 28, lineHeight:1.18, letterSpacing:"-0.01em", color:fg, overflowWrap:"anywhere" }}>{typeof title === "string" ? title.replace(/PKR (?=[-−]?\d)/g, "PKR\u00a0") : title}</h2>}
          {sub && <div style={{ ...TYPE.bodySm, color:fgSoft, marginTop:5, lineHeight:1.5 }}>{sub}</div>}
        </div>
        {(switches || actions) && !splitRow && <div style={{ display:"flex", flexWrap:"wrap", gap:SP.sm, alignItems:"center",
          justifyContent: compact ? "flex-start" : "flex-end", width: compact ? "100%" : undefined }}>
          {switches}{actions}</div>}
      </div>
      {splitRow && <div style={{ display:"flex", flexWrap:"wrap", gap:SP.sm, alignItems:"center", justifyContent:"space-between", marginTop:SP.md }}>
        <div style={{ display:"flex", flexWrap:"wrap", gap:SP.sm, alignItems:"center" }}>{switches}</div>
        <div style={{ display:"flex", flexWrap:"wrap", gap:SP.sm, alignItems:"center", justifyContent:"flex-end" }}>{actions}</div>
      </div>}
      {list.length > 0 && <KpiGrid min={compact ? 140 : 170} gap={compact ? SP.sm : SP.md} style={{ marginTop: compact ? SP.md : SP.lg }}>
        {list.map((k, i) => <KCard key={k.key || k.label || i} T={T} onDark={kOnDark} compact={compact} index={i} {...k} />)}
      </KpiGrid>}
      {children && <div style={{ marginTop: SP.md }}>{children}</div>}
    </section>
    </HeroInk.Provider>
  );
}

/** Pill switch for hero bands and toolbars: items = [[value, label, color?], …]. */
export function HeroSwitch({ T, value, onChange, items, onDark: onDarkProp, size = "md", ...rest }) {
  const ink = useHeroInk();
  const onDark = onDarkProp ?? (ink ? ink.onDark : true);
  return (
    <div {...dataProps(rest)} role="group" style={{ display:"inline-flex", flexWrap:"wrap", gap:2, padding:3, borderRadius:R.pill,
      background: onDark ? "rgba(255,255,255,0.08)" : T.surfaceRaised, border:`1px solid ${onDark ? "rgba(255,255,255,0.12)" : T.border}` }}>
      {items.map(([v, label, c]) => {
        const on = v === value;
        return <button key={String(v)} type="button" aria-pressed={on} onClick={() => onChange(v)} className="pmo-focusable ds-chip"
          style={{ border:0, cursor:"pointer", borderRadius:R.pill, padding: size === "sm" ? "4px 10px" : "6px 13px",
            font:`600 ${size === "sm" ? 11.5 : 12}px ${FONT.body}`,
            background: on ? (onDark ? (c || T.gold) : (c ? `${c}26` : T.rowActive)) : "transparent",
            color: on ? (onDark ? "#0B2740" : (c ? hueText(T, c) : T.text)) : (onDark ? "rgba(255,255,255,0.8)" : T.muted) }}>{label}</button>;
      })}
    </div>
  );
}

// ─── SECTION HEADER (icon tile + Fraunces title + insight) ───────────────────
export function SectionHead({ T, icon:Icon, title, insight, right, color, ...rest }) {
  const c = color || T.gold;
  return (
    <div {...dataProps(rest)} style={{ display:"flex", alignItems:"center", gap:SP.md, flexWrap:"wrap", marginBottom:SP.md }}>
      {Icon && <span aria-hidden="true" style={{ width:30, height:30, borderRadius:R.sm, flexShrink:0, display:"flex", alignItems:"center",
        justifyContent:"center", background:`${c}1F` }}><Icon size={15} color={hueText(T, c)} /></span>}
      <div style={{ flex:"1 1 220px", minWidth:0 }}>
        <div style={{ fontFamily:brandSerif(), fontSize:18, fontWeight:600, lineHeight:1.25, color:T.text }}>{title}</div>
        {insight && <div style={{ ...TYPE.caption, color:T.muted, marginTop:2 }}>{insight}</div>}
      </div>
      {right && <div style={{ display:"flex", gap:SP.sm, alignItems:"center", flexWrap:"wrap" }}>{right}</div>}
    </div>
  );
}

// ─── DATATABLE BLOCKS ────────────────────────────────────────────────────────
/** Focal name cell: optional mono code line, name 14/600 clamped to 2 lines, optional caption. */
export function NameCell({ T, name, code, sub, lines = 2, codeBelow = false, onClick, title, children }) {
  const codeEl = code ? <div style={{ ...TYPE.mono, fontSize:11, color:T.dim || T.muted, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{code}</div> : null;
  const nameEl = (
    <div title={title || (typeof name === "string" ? name : undefined)} style={{ fontFamily:FONT.body, fontSize:14, fontWeight:600, lineHeight:1.3,
      color:T.text, whiteSpace:"normal", display:"-webkit-box", WebkitLineClamp:lines, WebkitBoxOrient:"vertical", overflow:"hidden", overflowWrap:"anywhere" }}>{name}</div>
  );
  return (
    <div onClick={onClick} style={{ minWidth:0, display:"flex", flexDirection:"column", gap:2, cursor: onClick ? "pointer" : undefined }}>
      {!codeBelow && codeEl}{nameEl}{codeBelow && codeEl}
      {sub && <Caption T={T}>{sub}</Caption>}
      {children}
    </div>
  );
}

/** Muted caption text for secondary facts. */
export const Caption = ({ T, children, style }) => (
  <div style={{ ...TYPE.caption, color:T.muted, whiteSpace:"normal", overflowWrap:"anywhere", ...style }}>{children}</div>
);

/**
 * Money bar: the value + a hairline bar. `track` (DF / budget) is the full
 * width; `approved`, `released` and optional `paid` (STEP colours) are drawn
 * on the same scale. `value` defaults to `released ?? approved ?? track`. An
 * absent or zero value prints an em dash, never "0.0M".
 */
export function MoneyBar({ T, value, track, approved, released, paid, su, fmt = fmtM, align = "right", width = "100%",
  height = 3, showBar = true, label, title, delay = 0 }) {
  injectDsCss();
  const v = value !== undefined ? value : (released ?? approved ?? track);
  const scale = Math.max(Number(track) || 0, Number(su) || 0, Number(approved) || 0, Number(released) || 0, Number(paid) || 0);
  const pct = (x) => scale > 0 ? Math.max(0, Math.min(100, ((Number(x) || 0) / scale) * 100)) : 0;
  const tip = title || [
    su ? `SU requested ${fmtPKR(su)}` : null, track ? `DF recommended ${fmtPKR(track)}` : null,
    approved !== undefined ? `Approved ${fmtPKR(approved)}` : null, released !== undefined ? `Released ${fmtPKR(released)}` : null,
    paid !== undefined ? `Paid ${fmtPKR(paid)}` : null,
  ].filter(Boolean).join(" · ");
  const trackBg = T.mode === "dark" ? "rgba(255,255,255,0.09)" : "rgba(16,42,71,0.10)";
  const empty = fmt(v) === "—";
  return (
    <div title={tip || undefined} style={{ width, minWidth:0, display:"flex", flexDirection:"column", alignItems: align === "right" ? "flex-end" : "flex-start", gap:4 }}>
      <div style={{ fontFamily:FONT.body, fontSize:13, fontWeight:600, fontVariantNumeric:"tabular-nums", whiteSpace:"nowrap",
        color: empty ? T.dim || T.muted : T.text }}>{label ? <span style={{ ...TYPE.caption, color:T.muted, marginRight:4 }}>{label}</span> : null}{fmt(v)}</div>
      {showBar && scale > 0 && (
        <div aria-hidden="true" style={{ position:"relative", width:"100%", maxWidth:140, height, borderRadius:R.pill, background:trackBg, overflow:"hidden" }}>
          {approved ? <span className="ds-grow" style={{ position:"absolute", left:0, top:0, bottom:0, width:`${pct(approved)}%`, background:STEP.approved, opacity:0.9, borderRadius:R.pill, animationDelay:`${delay}ms` }} /> : null}
          {released ? <span className="ds-grow" style={{ position:"absolute", left:0, top:0, bottom:0, width:`${pct(released)}%`, background:STEP.released, borderRadius:R.pill, animationDelay:`${delay + 120}ms` }} /> : null}
          {paid ? <span className="ds-grow" style={{ position:"absolute", left:0, top:"50%", bottom:0, width:`${pct(paid)}%`, background:STEP.paid, animationDelay:`${delay + 240}ms` }} /> : null}
        </div>
      )}
    </div>
  );
}

/** Legend for MoneyBar (put it once above a table or in a ChartCard legend). */
export const moneyLegend = (T) => [
  { label:"DF recommended", color: T.mode === "dark" ? "rgba(255,255,255,0.22)" : "rgba(16,42,71,0.22)" },
  { label:"Approved", color:STEP.approved }, { label:"Released", color:STEP.released },
];

/**
 * Six-dot stage indicator (PDD not submitted → Approved), coloured like
 * STAGE_META. Closed = all six filled in the closed colour; an unknown stage
 * (indexOf === -1) = six hollow dots and the raw label.
 */
export function StageDots({ T, stage, showLabel = true, size = 7, short = false }) {
  const meta = STAGE_META[stage];
  const idx = STAGE_ORDER.indexOf(stage);
  const closed = stage === "closed";
  const c = meta ? meta.color : (T.dim || T.muted);
  const label = meta ? (short ? meta.short : meta.label) : (stage ? String(stage).replace(/_/g, " ") : "—");
  const step = closed ? STAGE_ORDER.length : idx + 1;
  return (
    <span role="img" aria-label={`Stage: ${label}${idx >= 0 ? ` (${idx + 1} of ${STAGE_ORDER.length})` : ""}`}
      title={meta ? meta.label : label} style={{ display:"inline-flex", alignItems:"center", gap:7, minWidth:0 }}>
      <span aria-hidden="true" style={{ display:"inline-flex", gap:3, flexShrink:0 }}>
        {STAGE_ORDER.map((s, i) => {
          const on = i < step;
          const cur = !closed && i === idx;
          return <span key={s} style={{ width:size, height:size, borderRadius:"50%", boxSizing:"border-box",
            background: on ? c : "transparent", border:`1.5px solid ${on ? c : (T.borderStrong || T.border)}`,
            opacity: on && !cur ? 0.55 : 1, boxShadow: cur ? `0 0 0 2px ${c}33` : "none" }} />;
        })}
      </span>
      {/* Dark rows: BRAND.blue as text is 3.7:1 at 11 px, so the label takes the bright blue (dots keep the stage hue). */}
      {showLabel && <span style={{ ...TYPE.caption, fontWeight:600, whiteSpace:"nowrap",
        color: !meta ? T.muted : (T.mode === "dark" && c === BRAND.blue && T.blueBright ? T.blueBright : hueText(T, c)) }}>{label}</span>}
    </span>
  );
}

/** CSS variables that DataTable rows read (opaque rows, gold hover edge). */
export const dsTableVars = (T) => ({
  "--ds-row": T.surface,
  "--ds-row-alt": T.mode === "dark" ? (T.surfaceRaised ? mix(T.surface, T.surfaceRaised) : T.surface) : (T.surface === "#FFFFFF" ? "#FAFBFD" : T.surface),
  "--ds-row-hover": T.mode === "dark" ? (T.surfaceHi || T.surfaceRaised) : (T.surfaceRaised || T.surface),
  "--ds-gold": T.gold, "--ds-muted": T.muted, "--ds-danger": hueText(T, T.danger || DATA.danger),
});
// Halfway between two hex colours (opaque zebra row); falls back to the first.
function mix(a, b) {
  const h = (x) => typeof x === "string" && /^#[0-9a-f]{6}$/i.test(x) ? [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)) : null;
  const A = h(a), B = h(b);
  if (!A || !B) return a;
  return "#" + A.map((v, i) => Math.round((v + B[i]) / 2).toString(16).padStart(2, "0")).join("");
}

/** Header cell style (sticky, opaque). */
export const dsTh = (T, { align = "left", width, sticky } = {}) => ({
  ...TYPE.label, color:T.muted, textAlign:align, padding:"10px 12px 9px", whiteSpace:"nowrap", width,
  background:T.surfaceRaised, boxShadow:`inset 0 -1px 0 ${T.border}`, position:"sticky", top:0,
  ...(sticky ? { right:0 } : null),
});
/** Body cell style. Wraps by default (2-line names), never ellipsis-cuts money. */
export const dsTd = (T, { align = "left", width, nowrap = false } = {}) => ({
  ...TYPE.bodySm, color:T.text, padding:"11px 12px", textAlign:align, width,
  borderBottom:`1px solid ${T.border}`, verticalAlign:"middle", whiteSpace: nowrap ? "nowrap" : "normal",
});

/** Row action buttons: revealed on row hover/focus, always shown on touch. Put it in a `sticky:"right"` column. */
export function RowActions({ T, children }) {
  injectDsCss();
  return <div className="ds-act" style={{ display:"inline-flex", gap:4, alignItems:"center", justifyContent:"flex-end" }}
    onClick={(e) => e.stopPropagation()}>{children}</div>;
}
/** Icon action for RowActions; `danger` gives the neutral-until-hovered bin. */
export function RowAction({ T, icon:Icon, title, onClick, danger, ...rest }) {
  return (
    <button {...rest} type="button" title={title} aria-label={title} onClick={(e) => { e.stopPropagation(); onClick?.(e); }}
      className={`pmo-focusable${danger ? " ds-bin" : ""}`}
      style={{ width:28, height:28, display:"inline-flex", alignItems:"center", justifyContent:"center", borderRadius:R.sm,
        border:`1px solid ${T.border}`, background:T.surface, color: danger ? undefined : T.muted, cursor:"pointer" }}>
      <Icon size={14} />
    </button>
  );
}

/**
 * DataTable: composable table with the Wave 2 row style, sticky header, an
 * optional sticky actions column and a phone card list (never sideways scroll).
 *   columns: [{ key, label, width, align, render(row, i), sortKey, sticky:"right", th:{…}, td:{…}, hideOnPhone }]
 *   sort/onSort: pass `sort` and `toggle` from useTableSort + SortHeader if you want sorting; or render your own header via `header`.
 *   phone: true/false (default: viewport < 640). `card(row, i)` renders a custom phone card, else one is built from
 *   `cardTitle(row)`, `cardCode(row)` and the other columns.
 */
export function DataTable({ T, columns, rows, rowKey = (r, i) => r.id ?? i, onRowClick, rowProps, phone, card, cardTitle, cardCode,
  cardActions, header, empty, maxHeight, minWidth, style, tableStyle, ...rest }) {
  injectDsCss();
  const vp = useViewport();
  const asCards = phone ?? vp.isMobile;
  if (!rows || rows.length === 0) return empty || null;
  if (asCards) {
    return <PhoneCards T={T} rows={rows} rowKey={rowKey} onRowClick={onRowClick} render={card} rowProps={rowProps}
      title={cardTitle} code={cardCode} actions={cardActions}
      fields={columns.filter(c => !c.hideOnPhone && !c.sticky && c.key !== columns[0].key)} {...rest} />;
  }
  return (
    <div {...dataProps(rest)} className="pmo-scroll" style={{ overflow:"auto", maxHeight, ...dsTableVars(T), borderRadius:R.lg, ...style }}>
      <table className="ds-table" style={{ minWidth, tableLayout: columns.some(c => c.width) ? "fixed" : "auto", ...tableStyle }}>
        {header || (
          <thead><tr>
            {columns.map(c => <th key={c.key} scope="col" className={c.sticky ? "ds-sticky-r" : undefined}
              style={{ ...dsTh(T, { align:c.align, width:c.width, sticky:c.sticky }), ...c.th }}>{c.label}</th>)}
          </tr></thead>
        )}
        <tbody>
          {rows.map((r, i) => {
            const extra = rowProps ? rowProps(r, i) : null;
            return (
              <tr key={rowKey(r, i)} {...extra} className={`ds-tr${extra?.className ? " " + extra.className : ""}`}
                data-click={onRowClick ? "" : undefined} onClick={onRowClick ? () => onRowClick(r, i) : extra?.onClick}
                tabIndex={onRowClick ? 0 : undefined}
                onKeyDown={onRowClick ? (e) => { if (e.key === "Enter" && e.target === e.currentTarget) onRowClick(r, i); } : undefined}>
                {columns.map(c => <td key={c.key} className={c.sticky ? "ds-sticky-r" : undefined}
                  style={{ ...dsTd(T, { align:c.align, width:c.width, nowrap:c.nowrap }), ...(typeof c.td === "function" ? c.td(r, i) : c.td) }}>
                  {c.render ? c.render(r, i) : r[c.key]}</td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Phone card list for table rows. `render(row, i)` = custom card body; otherwise
 * `title(row)` (+ `code(row)`) is the focal line and `fields` (columns) become
 * label / value pairs in two columns. `actions(row)` sits top-right.
 */
export function PhoneCards({ T, rows, rowKey = (r, i) => r.id ?? i, onRowClick, render, title, code, fields = [], actions, rowProps, gap = SP.sm, ...rest }) {
  injectDsCss();
  return (
    <div {...dataProps(rest)} style={{ display:"flex", flexDirection:"column", gap, minWidth:0 }}>
      {rows.map((r, i) => {
        const extra = rowProps ? rowProps(r, i) : null;
        return (
          <div key={rowKey(r, i)} {...extra} className="ds-pcard ds-rise" data-click={onRowClick ? "" : undefined}
            role={onRowClick ? "button" : undefined} tabIndex={onRowClick ? 0 : undefined}
            onClick={onRowClick ? () => onRowClick(r, i) : undefined}
            onKeyDown={onRowClick ? (e) => { if (e.key === "Enter") onRowClick(r, i); } : undefined}
            style={{ position:"relative", minWidth:0, padding:"12px 14px", borderRadius:R.lg, background:T.surface,
              border:`1px solid ${T.border}`, boxShadow:T.shadowSm, cursor: onRowClick ? "pointer" : undefined,
              animationDelay:`${Math.min(i, 8) * 40}ms` }}>
            {render ? render(r, i) : (<>
              <div style={{ display:"flex", gap:SP.sm, alignItems:"flex-start" }}>
                <div style={{ flex:1, minWidth:0 }}>
                  <NameCell T={T} name={title ? title(r) : r.name} code={code ? code(r) : undefined} />
                </div>
                {actions && <div onClick={(e) => e.stopPropagation()} style={{ display:"flex", gap:4, flexShrink:0 }}>{actions(r)}</div>}
              </div>
              {fields.length > 0 && <div style={{ display:"grid", gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)", gap:"8px 12px", marginTop:10 }}>
                {fields.map(f => (
                  <div key={f.key} style={{ minWidth:0 }}>
                    <div style={{ ...TYPE.label, fontSize:9.5, color:T.muted }}>{f.phoneLabel || f.label}</div>
                    <div style={{ ...TYPE.bodySm, color:T.text, marginTop:2, minWidth:0, overflowWrap:"anywhere" }}>
                      {f.render ? f.render(r, i) : (r[f.key] ?? "—")}</div>
                  </div>
                ))}
              </div>}
            </>)}
          </div>
        );
      })}
    </div>
  );
}

// ─── CHARTS ──────────────────────────────────────────────────────────────────
/** Brand categorical palette: gold leader, then blues and teals (no olive or lime). */
export function brandPalette(T, n = 8, { leader = true } = {}) {
  const base = [T.blue || BRAND.blue, T.positive || DATA.positive, T.blueBright || BRAND.blueBright, T.cyan || DATA.cyan,
    T.violet || DATA.violet, "#5B7FB5", "#3AA6A0", "#7FB2E6", "#2E5E8C", "#6FD3C4"];
  const list = leader ? [T.gold || BRAND.gold, ...base] : base;
  const out = [];
  for (let i = 0; i < n; i++) out.push(list[i % list.length]);
  return out;
}

/** Recharts `interval` so ticks never collide: ~minPx per label. */
export const tickInterval = (width, count, minPx = 56) => {
  if (!width || !count) return "preserveStartEnd";
  const fit = Math.max(1, Math.floor(width / minPx));
  return count <= fit ? 0 : Math.ceil(count / fit) - 1;
};

let _cv = null;
/** YAxis width fitted to the longest formatted label (canvas measure). */
export function yAxisWidth(values, fmt = (v) => String(v), { font = `10.5px ${FONT.body}`, min = 28, max = 140, pad = 12 } = {}) {
  try {
    _cv = _cv || document.createElement("canvas");
    const ctx = _cv.getContext("2d");
    ctx.font = font;
    const w = Math.max(0, ...(values || []).map(v => ctx.measureText(String(fmt(v))).width));
    return Math.max(min, Math.min(max, Math.ceil(w + pad)));
  } catch { return 56; }
}

/** Axis title: pass as `label` to XAxis / YAxis. */
export const axisTitle = (T, text, { axis = "y", side = "left" } = {}) => axis === "y"
  ? { value:text, angle: side === "left" ? -90 : 90, position: side === "left" ? "insideLeft" : "insideRight",
      style:{ textAnchor:"middle", fill:T.muted, fontSize:10.5, fontFamily:FONT.body, fontWeight:600 } }
  : { value:text, position:"insideBottom", offset:-2, style:{ fill:T.muted, fontSize:10.5, fontFamily:FONT.body, fontWeight:600 } };

/** Value label renderer for <Bar label={barValueLabel(T, fmt)} />. */
export const barValueLabel = (T, fmt = (v) => v, { position = "top", inside = false, min = 0 } = {}) => (p) => {
  const { x, y, width, height, value } = p;
  if (value === null || value === undefined || Math.abs(Number(value)) <= min) return null;
  const horizontal = position === "right";
  const tx = horizontal ? x + width + 6 : x + width / 2;
  const ty = horizontal ? y + height / 2 + 3.5 : (inside ? y + 13 : y - 5);
  return <text x={tx} y={ty} textAnchor={horizontal ? "start" : "middle"} fontSize={10.5} fontWeight={600}
    fontFamily={FONT.body} fill={inside ? "#fff" : T.textSoft || T.text} style={{ fontVariantNumeric:"tabular-nums" }}>{fmt(value)}</text>;
};

/** Legend row (series order). items = [{label, color, dash?, line?}] */
export function LegendRow({ T, items, onPick, active }) {
  if (!items || !items.length) return null;
  return (
    <div role="list" style={{ display:"flex", flexWrap:"wrap", gap:"6px 14px", alignItems:"center" }}>
      {items.map((it) => {
        const on = !active || active === it.key || active === it.label;
        const Tag = onPick ? "button" : "span";
        return (
          <Tag key={it.key || it.label} role="listitem" type={onPick ? "button" : undefined} onClick={onPick ? () => onPick(it.key || it.label) : undefined}
            className={onPick ? "pmo-focusable" : undefined}
            style={{ display:"inline-flex", alignItems:"center", gap:6, ...TYPE.caption, color: on ? T.textSoft || T.text : T.dim,
              opacity: on ? 1 : 0.55, background:"none", border:0, padding:0, cursor: onPick ? "pointer" : "default", font:`500 11px ${FONT.body}` }}>
            {it.line || it.dash
              ? <svg width="16" height="8" aria-hidden="true"><line x1="0" y1="4" x2="16" y2="4" stroke={it.color} strokeWidth="2" strokeDasharray={it.dash ? "4 3" : undefined} /></svg>
              : <span aria-hidden="true" style={{ width:9, height:9, borderRadius:3, background:it.color, flexShrink:0 }} />}
            {it.label}
          </Tag>
        );
      })}
    </div>
  );
}

/**
 * ChartCard: title + one-line insight, legend row (series order), optional
 * actions, then the chart. It only frames the chart: the chart inside keeps its
 * own animation (dashboard redraw-on-scroll, Inventory draw-once). Use
 * `useChartWidth` for tick density.
 */
export function ChartCard({ T, title, insight, icon:Icon, color, legend, actions, height, children, footer, pad = SP.lg, style, ...rest }) {
  injectDsCss();
  const c = color || T.gold;
  return (
    <section {...dataProps(rest)} className="ds-rise" style={{ minWidth:0, display:"flex", flexDirection:"column", gap:SP.sm,
      padding:pad, borderRadius:R.lg, background:T.surface, border:`1px solid ${T.border}`, boxShadow:T.shadowSm, ...style }}>
      <div style={{ display:"flex", gap:SP.md, alignItems:"flex-start" }}>
        {Icon && <span aria-hidden="true" style={{ width:28, height:28, borderRadius:R.sm, flexShrink:0, display:"flex", alignItems:"center",
          justifyContent:"center", background:`${c}1F` }}><Icon size={14} color={hueText(T, c)} /></span>}
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ fontFamily:brandSerif(), fontSize:16.5, fontWeight:600, lineHeight:1.25, color:T.text }}>{title}</div>
          {insight && <div style={{ ...TYPE.caption, color:T.muted, marginTop:2 }}>{insight}</div>}
        </div>
        {actions && <div style={{ display:"flex", gap:6, alignItems:"center", flexShrink:0 }}>{actions}</div>}
      </div>
      {legend && <LegendRow T={T} items={legend} />}
      <div style={{ minWidth:0, height, position:"relative" }}>{children}</div>
      {footer && <div style={{ ...TYPE.caption, color:T.muted }}>{footer}</div>}
    </section>
  );
}

/** Width of an element (for tick density): const [ref, w] = useChartWidth(); */
export function useChartWidth() {
  const [w, setW] = useState(0);
  const ro = useRef(null);
  const ref = useCallback((el) => {
    ro.current?.disconnect(); ro.current = null;
    if (!el) return;
    setW(el.getBoundingClientRect().width);
    if (typeof ResizeObserver !== "undefined") {
      ro.current = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
      ro.current.observe(el);
    }
  }, []);
  return [ref, w];
}

// ─── TOASTS ──────────────────────────────────────────────────────────────────
// toast({ message, tone, undo, undoLabel, duration }) from anywhere (also
// window.pmoToast). The stack sits bottom-centre (above the phone tab bar),
// clear of the assistant. <ToastHost T={T} /> renders it with the live theme;
// if no host is mounted, one is created on <body> with the dark tokens.
let toastSeq = 0;
let toastList = [];
const toastSubs = new Set();
const emit = () => toastSubs.forEach(f => f(toastList));
let hostMounted = 0;
let autoRoot = null;

export function toast(opts) {
  const o = typeof opts === "string" ? { message: opts } : (opts || {});
  const id = ++toastSeq;
  const t = { id, tone:"info", duration: o.undo ? 6000 : 4000, ...o };
  toastList = [...toastList.slice(-3), t];
  emit();
  if (!hostMounted && typeof document !== "undefined" && !autoRoot) {
    const el = document.createElement("div");
    el.setAttribute("data-ds-toast-root", "");
    document.body.appendChild(el);
    autoRoot = createRoot(el);
    autoRoot.render(<ToastStack T={DK} />);
  }
  return id;
}
export const dismissToast = (id) => { toastList = toastList.filter(t => t.id !== id); emit(); };
if (typeof window !== "undefined") window.pmoToast = toast;

export function ToastHost({ T }) {
  useEffect(() => {
    hostMounted++;
    if (autoRoot) { const r = autoRoot; autoRoot = null; setTimeout(() => r.unmount(), 0); document.querySelector("[data-ds-toast-root]")?.remove(); }
    return () => { hostMounted--; };
  }, []);
  return <ToastStack T={T} />;
}

function ToastStack({ T }) {
  injectDsCss();
  const [list, setList] = useState(toastList);
  const vp = useViewport();
  useEffect(() => { toastSubs.add(setList); return () => toastSubs.delete(setList); }, []);
  // Portalled to <body> (Wave 2, shell): inside the app tree a parent stacking context put the stack
  // under a Dialog's backdrop in light mode, so a refused save was blurred behind the window.
  // Two live regions that always exist (so additions are announced): polite for news, assertive
  // for errors (an alert nested in a polite region could be read twice).
  const isDanger = (t) => t.tone === "danger" || t.tone === "error";
  const region = { display:"flex", flexDirection:"column", gap:8, alignItems:"center", width:"100%" };
  const stack = (
    <div data-ds-toasts="" style={{ position:"fixed", left:"50%", transform:"translateX(-50%)", zIndex:1600,
      bottom: vp.isCompact ? "calc(70px + env(safe-area-inset-bottom, 0px))" : 24,
      display:"flex", flexDirection:"column", gap:8, alignItems:"center", width: vp.isMobile ? "calc(100% - 24px)" : "auto", pointerEvents:"none" }}>
      <div aria-live="assertive" aria-atomic="false" style={region}>{list.filter(isDanger).map(t => <ToastItem key={t.id} T={T} t={t} />)}</div>
      <div aria-live="polite" role="status" style={region}>{list.filter(t => !isDanger(t)).map(t => <ToastItem key={t.id} T={T} t={t} />)}</div>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(stack, document.body) : stack;
}

function ToastItem({ T, t }) {
  const c = { info:T.blueBright, success:T.positive, positive:T.positive, warning:T.warning, danger:T.danger, error:T.danger, gold:T.gold }[t.tone] || T.blueBright;
  const timer = useRef(null);
  const left = useRef(t.duration);
  const started = useRef(0);
  // Paused while the pointer is over it OR keyboard focus is inside it (WCAG 2.2.1): an Undo
  // reached with Tab never vanishes under the user. When it closes with focus inside, focus
  // goes back to where it came from instead of falling to <body>.
  const hover = useRef(false), focus = useRef(false), running = useRef(false), back = useRef(null);
  const start = () => { if (running.current || hover.current || focus.current) return; running.current = true;
    started.current = Date.now(); timer.current = setTimeout(() => dismissToast(t.id), Math.max(400, left.current)); };
  const pause = () => { if (!running.current) return; running.current = false; clearTimeout(timer.current); left.current -= Date.now() - started.current; };
  useEffect(() => { start(); return () => {
    clearTimeout(timer.current);
    const el = back.current;
    if (focus.current && el && el.isConnected) setTimeout(() => { try { el.focus(); } catch { /* gone */ } }, 0);
  }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const dark = T.mode === "dark";
  return (
    <div className="ds-toast"
      onMouseEnter={() => { hover.current = true; pause(); }} onMouseLeave={() => { hover.current = false; start(); }}
      onFocus={(e) => { if (!focus.current && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) back.current = e.relatedTarget;
        focus.current = true; pause(); }}
      onBlur={(e) => { if (e.currentTarget.contains(e.relatedTarget)) return; focus.current = false; start(); }}
      style={{ pointerEvents:"auto", position:"relative", overflow:"hidden", display:"flex", alignItems:"center", gap:12,
        minWidth:260, maxWidth:"min(520px, 100%)", width:"100%", padding:"11px 12px 13px 14px", borderRadius:R.md,
        background: dark ? "rgba(20,36,60,0.97)" : "rgba(255,255,255,0.98)", border:`1px solid ${T.borderStrong}`,
        boxShadow:T.shadowLg, color:T.text, backdropFilter:"blur(8px)", WebkitBackdropFilter:"blur(8px)" }}>
      <span aria-hidden="true" style={{ width:8, height:8, borderRadius:"50%", background:c, flexShrink:0, boxShadow:`0 0 0 3px ${c}33` }} />
      <div style={{ flex:1, minWidth:0, ...TYPE.bodySm, color:T.text, lineHeight:1.4 }}>
        {t.title && <div style={{ fontWeight:700 }}>{t.title}</div>}
        <div>{t.message}</div>
      </div>
      {t.undo && <button type="button" className="pmo-focusable" onClick={() => { dismissToast(t.id); t.undo(); }}
        style={{ border:0, background:"transparent", color:goldText(T), font:`700 12.5px ${FONT.body}`, cursor:"pointer", padding:"4px 6px", borderRadius:R.sm }}>
        {t.undoLabel || "Undo"}</button>}
      <button type="button" aria-label="Dismiss" title="Dismiss" className="pmo-focusable" onClick={() => dismissToast(t.id)}
        style={{ border:0, background:"transparent", color:T.muted, cursor:"pointer", width:24, height:24, borderRadius:R.sm, fontSize:16, lineHeight:1 }}>×</button>
      <span aria-hidden="true" className="ds-drain" style={{ position:"absolute", left:0, right:0, bottom:0, height:2, background:c, opacity:0.8,
        animationDuration:`${t.duration}ms` }} />
    </div>
  );
}

// ─── DATE FIELD ──────────────────────────────────────────────────────────────
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
/** "2027-01-05" → "05 Jan 2027" (empty/invalid → ""). */
export function fmtDMY(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  if (!m) return "";
  const mo = +m[2];
  if (mo < 1 || mo > 12) return "";
  return `${m[3]} ${MON[mo - 1]} ${m[1]}`;
}
/** Today in Pakistan time (PKT, UTC+5) as ISO yyyy-mm-dd. */
export function todayISO(offsetDays = 0) {
  const d = new Date(Date.now() + 5 * 3600e3 + offsetDays * 86400e3);
  return d.toISOString().slice(0, 10);
}
export const DATE_PRESETS = [{ label:"Today", days:0 }, { label:"In 3 days", days:3 }, { label:"Next week", days:7 }];

/**
 * DateField: shows dd Mon yyyy with a gold calendar icon; value in and out is
 * ISO yyyy-mm-dd (or "" when cleared), so data never changes shape. The native
 * date input sits invisibly over the field: tapping opens the system picker on
 * iPhone/Android, a click opens it on desktop (showPicker), and the keyboard
 * still works. `presets` = true (Today / In 3 days / Next week) or a list of
 * { label, days } | { label, iso }.
 */
// onCommit (optional): called as well when a preset chip or the × is pressed (single deliberate
// clicks), so an editor that saves only on Enter/tick can still save those at once.
// inputProps / clearProps: extra attributes (data-*, onKeyDown, onBlur) for the inner date input and the ×.
export function DateField({ T, value, onChange, onCommit, min, max, presets, placeholder = "Pick a date", clearable = true, disabled,
  size = "md", full = true, id, "aria-label": ariaLabel, required, style, inputProps, clearProps, ...rest }) {
  injectDsCss();
  const inp = useRef(null);
  const v = value ? String(value).slice(0, 10) : "";
  const shown = fmtDMY(v);
  const h = size === "sm" ? 32 : 38;
  const open = () => { try { inp.current?.showPicker?.(); } catch { /* not allowed: focus is enough */ } };
  const list = presets === true ? DATE_PRESETS : (presets || []);
  const set = (iso) => onChange?.(iso);
  const commit = (iso) => { set(iso); onCommit?.(iso); };
  const { onKeyDown: inKey, ...inRest } = inputProps || {};
  return (
    <div {...dataProps(rest)} style={{ display:"flex", flexDirection:"column", gap:6, width: full ? "100%" : undefined, minWidth:0, ...style }}>
      <div className="ds-date" style={{ position:"relative", display:"flex", alignItems:"center", gap:8, height:h, minWidth: full ? 0 : 150,
        padding:"0 10px", borderRadius:R.sm, background:T.inputBg, border:`1px solid ${T.inputBorder}`, opacity: disabled ? 0.55 : 1,
        "--ds-ring": `${T.blueBright}33`, "--ds-focus": T.inputFocus || T.blueBright }}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={goldText(T)} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink:0 }}>
          <rect x="3" y="4.5" width="18" height="16.5" rx="2.5" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4" /><circle cx="12" cy="15" r="1.3" fill={goldText(T)} stroke="none" />
        </svg>
        <span style={{ flex:1, minWidth:0, font:`${v ? 500 : 400} ${size === "sm" ? 12 : 13}px ${FONT.body}`, color: v ? T.text : T.dim || T.muted,
          fontVariantNumeric:"tabular-nums", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{shown || placeholder}</span>
        <input ref={inp} {...inRest} id={id} type="date" value={v} min={min} max={max} disabled={disabled} required={required}
          aria-label={ariaLabel || placeholder} onClick={open}
          onKeyDown={(e) => { inKey?.(e); if (e.defaultPrevented) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } }}
          onChange={(e) => set(e.target.value || "")}
          style={{ position:"absolute", inset:0, width:"100%", height:"100%", opacity:0, cursor: disabled ? "not-allowed" : "pointer",
            border:0, padding:0, margin:0, fontSize:16 /* iOS: no zoom on focus */, colorScheme: T.mode === "dark" ? "dark" : "light",
            zIndex:1, WebkitAppearance:"none", appearance:"none", background:"transparent" }} />
        {clearable && v && !disabled && (
          <button {...clearProps} type="button" aria-label="Clear date" title="Clear date" onClick={() => commit("")} className="pmo-focusable"
            style={{ position:"relative", zIndex:2, border:0, background:"transparent", color:T.muted, cursor:"pointer",
              width:22, height:22, borderRadius:R.sm, fontSize:15, lineHeight:1, flexShrink:0 }}>×</button>
        )}
      </div>
      {list.length > 0 && !disabled && (
        <div role="group" aria-label="Quick dates" style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
          {list.map(p => {
            const iso = p.iso || todayISO(p.days || 0);
            const on = iso === v;
            return <button key={p.label} type="button" onClick={() => commit(iso)} aria-pressed={on} className="pmo-focusable ds-chip"
              style={{ padding:"4px 10px", borderRadius:R.pill, cursor:"pointer", font:`600 11.5px ${FONT.body}`,
                border:`1px solid ${on ? T.gold : T.border}`, background: on ? `${T.gold}24` : "transparent", color: on ? goldText(T) : T.muted }}>{p.label}</button>;
          })}
        </div>
      )}
    </div>
  );
}

// Re-exported for page agents that want a gold primary in dialogs.
export const GoldButton = (props) => <Button variant="gold" {...props} />;
