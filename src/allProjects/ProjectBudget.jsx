// The budget of one project in SAP, as it stands: what was released pours into what was spent, what is on order and what is
// left. The living glass is projectGlass.js, its geometry pourScene.js; this lays the words around it and rolls the figures.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BRAND, DATA, FONT, R, SP, STEP, TYPE } from "../theme";
import { hueText } from "../ds.jsx";
import { mountPour } from "./projectGlass.js";
import { paintPour } from "./projectStill.js";
import { budgetParts, pourScene } from "./pourScene.js";
import { day, pctText, rs } from "./records.js";

const rgb = (h) => [1, 3, 5].map((i) => parseInt(String(h).slice(i, i + 2), 16));
/** The liquid of a colour: a dark ochre would look like mud in the glass, so it is made a clear amber of the same hue. */
const liquid = (h) => { const c = rgb(h), hi = Math.max(...c), lo = Math.min(...c), up = 214 / (hi + lo); return up > 1 && c[0] === hi && c[2] === lo && c[1] > hi * 0.4 ? c.map((v) => Math.min(255, v * up)) : c; };
const CALM = () => !!window.__PMO_SIM__ || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const HIDDEN = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const GROUND = {
  light: "linear-gradient(180deg, #FFFFFF 0%, #FBFCFE 46%, #EFF4FA 100%)",
  dark: "radial-gradient(70% 70% at 20% 34%, rgba(43,140,200,.10), transparent 62%), radial-gradient(60% 60% at 92% 40%, rgba(139,124,226,.08), transparent 60%), linear-gradient(180deg, #0E2140 0%, #0A182F 48%, #081325 100%)",
};

/** A figure that rolls from the last project's value to this one's while the liquid moves. */
function Rolling({ value, first = 1250 }) {
  const el = useRef(null), at = useRef(0), fresh = useRef(true);
  useLayoutEffect(() => {
    const from = at.current, ms = fresh.current ? first : 820; fresh.current = false; if (!el.current) return undefined;
    if (CALM() || from === value) { at.current = value; el.current.textContent = rs(value); return undefined; }
    let raf = 0, t0 = 0; const tick = (t) => { t0 ||= t; const u = Math.min(1, (t - t0) / ms); at.current = u >= 1 ? value : from + (value - from) * (1 - Math.pow(1 - u, 4)); if (el.current) el.current.textContent = rs(at.current); if (u < 1) raf = requestAnimationFrame(tick); };
    el.current.textContent = rs(from); raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [value, first]);
  return <><span ref={el} aria-hidden="true" /><span style={HIDDEN}>{rs(value)}</span></>;
}

function Glass({ scene, hot }) {
  const host = useRef(null), api = useRef(null), still = useRef(null), tries = useRef(0), [flat, setFlat] = useState(false);
  // a phone may take the graphics away from a page in the background: the still picture stands in, and it is tried again twice
  const onFail = useCallback((lost) => { setFlat(true); if (lost && tries.current++ < 2) setTimeout(() => setFlat(false), 1500); }, []);
  useEffect(() => { if (flat || !host.current) return undefined; api.current = mountPour(host.current, { onFail }); if (scene) api.current.set(scene); return () => { api.current?.destroy(); api.current = null; }; }, [flat, onFail]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (flat) { if (still.current && scene) paintPour(still.current, scene, hot); } else if (scene) api.current?.set(scene); }, [flat, scene]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (flat) { if (still.current && scene) paintPour(still.current, scene, hot); } else api.current?.hot(hot); }, [flat, hot]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={host} aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>{flat && <canvas ref={still} style={{ position: "absolute", inset: 0 }} />}</div>;
}

export default function ProjectBudget({ T, row, compact, sync }) {
  const box = useRef(null), [w, setW] = useState(0), [hot, setHot] = useState(null), light = T.mode === "light", own = typeof window !== "undefined" && !!window.__PMO_THEME__;
  useLayoutEffect(() => { const el = box.current; if (!el) return undefined; const read = () => setW(el.clientWidth); read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => setHot(null), [row.id]);
  const parts = useMemo(() => budgetParts(row), [row]), hues = [DATA.positive, DATA.warning, BRAND.blueBright, STEP.released, DATA.danger];
  const S = useMemo(() => (w ? pourScene({ width: w, compact, light, v: parts.v, colors: hues.slice(0, 4).map(liquid), over: rgb(hues[4]) }) : null), [w, compact, light, parts]); // eslint-disable-line react-hooks/exhaustive-deps

  const U = S?.U || 1, over = parts.over > 0, of = (i, none) => (!(parts.shares[i] > 0) ? none : `${pctText(parts.shares[i])} of released`);
  const said = [
    { id: "spent", k: "Spent", v: parts.spent, c: hues[0], share: of(0, "Nothing spent yet"), say: "Booked in SAP as spent" },
    { id: "ordered", k: "Ordered", v: parts.ordered, c: hues[1], share: of(1, "Nothing on order"), say: "On order, not spent yet" },
    over ? { id: "over", k: "Over by", v: parts.over, c: hues[4], share: parts.released > 0 ? `${pctText(parts.shares[2])} above released` : "Nothing was released", say: "Beyond what was released" }
      : { id: "left", k: "Left", v: parts.left, c: hues[2], share: of(2, parts.released > 0 ? "Nothing left" : "Nothing released yet"), say: "Free to order or spend" },
  ];
  const long = Math.max(...said.map((s) => rs(s.v).length)), head = rs(parts.released).length;
  // a mouse that merely rests where the page opened lights nothing: the picture is seen whole until it is moved
  const aim = (e, i) => e.pointerType === "mouse" && (e.movementX || e.movementY) && setHot(i);
  const point = (i) => ({ onPointerMove: (e) => aim(e, i), onPointerLeave: (e) => e.pointerType === "mouse" && setHot(null), onFocus: (e) => e.target.matches(":focus-visible") && setHot(i), onBlur: () => setHot(null), onClick: () => compact && setHot((h) => (h === i ? null : i)) });
  const Name = ({ s, size }) => <span style={{ display: "inline-flex", alignItems: "center", gap: 7, font: `600 ${size}px/1.3 ${FONT.body}`, color: T.textSoft || T.text }}><i aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 3, background: s.c, flexShrink: 0 }} />{s.k}</span>;
  const figure = (size, c) => ({ ...TYPE.metric, fontSize: size, lineHeight: 1.12, color: c || T.text, whiteSpace: "nowrap", transition: "color .2s ease" });
  const tint = (i, s) => (s.id === "over" || hot === i ? hueText(T, s.c) : T.text);

  const ground = own ? `linear-gradient(180deg, ${T.surfaceRaised} 0%, ${T.surface} 62%)` : light ? GROUND.light : GROUND.dark;
  return (
    <section data-all-budget={row.id} aria-label="Budget in SAP" style={{ position: "relative", borderRadius: R.xl, overflow: "hidden", border: `1px solid ${T.border}`, background: ground, boxShadow: T.shadow }}>
      <div ref={box} style={{ position: "relative", height: S ? S.h : compact ? 290 : 430 }}>
        <Glass scene={S} hot={hot} />

        <div style={{ position: "absolute", left: compact ? SP.lg : 28 * U, right: compact ? SP.lg : 28 * U, top: compact ? 14 : 22 * U, display: "flex", alignItems: "flex-end", gap: compact ? SP.lg : 44 }}>
          <div>
            <Name s={{ k: "Released, all years", c: hues[3] }} size={compact ? 12.5 : 13.5} />
            <div data-all-figure="released" style={figure(compact ? Math.min(30, 330 / head / 0.62) : 42 * Math.min(1.15, U))}><small style={{ font: `600 ${compact ? 13 : 16}px ${FONT.body}`, color: T.muted, letterSpacing: 0, marginRight: 7 }}>PKR</small><Rolling value={parts.released} /></div>
          </div>
          {!compact && Math.abs(row.budget - row.released) > 0.5 && <div style={{ paddingBottom: 6 }}>
            <div style={{ font: `500 12.5px/1.4 ${FONT.body}`, color: T.muted }}>Budget in SAP</div>
            <div data-all-figure="budget" style={{ ...figure(19), color: T.textSoft || T.text }}><Rolling value={row.budget} /></div>
          </div>}
          {!compact && sync && <div style={{ marginLeft: "auto", alignSelf: "flex-start", font: `500 12px/1.5 ${FONT.body}`, color: T.muted }}>As SAP had it on {day(sync.report_date || sync.captured_at)}</div>}
        </div>

        {S && parts.v.prior < 1 && (compact
          ? <div data-all-prior="" style={{ position: "absolute", left: SP.lg, right: SP.lg, top: 67, font: `500 12px/1.35 ${FONT.body}`, color: T.muted, whiteSpace: "nowrap" }}><b style={{ color: T.textSoft || T.text, fontVariantNumeric: "tabular-nums" }}>{rs(parts.prior)}</b> of it before FY 2026-27</div>
          : [["before FY 2026-27", parts.prior, { left: 28 * U }], ["in FY 2026-27", parts.inYear, { right: w - (S.tanks[0].x - parts.v.f0 * S.R0 - 20 * U), textAlign: "right" }]].map(([k, v, place], i) => <div key={k} data-all-prior={i ? "in" : "before"} style={{ position: "absolute", top: S.axis + S.R0 + 13 * U, font: `500 12px/1.35 ${FONT.body}`, color: T.muted, whiteSpace: "nowrap", ...place }}><b style={{ display: "block", fontSize: 14.5, color: T.textSoft || T.text, fontVariantNumeric: "tabular-nums" }}>{i ? "+ " : ""}{rs(v)}</b>{k}</div>))}

        {S && !compact && said.map((s, i) => { const t = S.tanks[i], right = t.x - t.a - t.wall - 20, left = i ? S.tanks[i - 1].x + t.a + t.wall + 14 : 22 * U, size = Math.min(27 * Math.min(1.15, U), (right - left) / (long * 0.6));
          return <div key={i} role="group" tabIndex={0} aria-label={s.k} className="pmo-focusable" data-all-part={s.id} {...point(i)} style={{ position: "absolute", left, width: t.x + t.a + t.wall + 6 - left, top: t.top - 8, height: t.floor + t.base - t.top + 14, borderRadius: R.md, cursor: "default" }}>
            <div style={{ position: "absolute", left: 0, width: right - left, top: "50%", transform: "translateY(-50%)", textAlign: "right" }}>
              <Name s={s} size={14} />
              <div data-all-figure={s.id} style={figure(size, tint(i, s))}><Rolling value={s.v} /></div>
              <div style={{ font: `500 13px/1.45 ${FONT.body}`, color: T.muted, minHeight: 19 }}>{hot === i ? s.say : s.share}</div>
            </div>
          </div>; })}
      </div>

      {compact && <div style={{ padding: `0 0 ${SP.md}px` }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
          {said.map((s, i) => <button key={i} type="button" className="pmo-focusable" data-all-part={s.id} aria-pressed={hot === i} {...point(i)} style={{ background: "none", border: 0, padding: "2px 2px 6px", textAlign: "center", cursor: "pointer", minWidth: 0 }}>
            <Name s={s} size={13} />
            <div data-all-figure={s.id} style={figure(Math.min(17, 106 / (long * 0.6)), tint(i, s))}><Rolling value={s.v} /></div>
            <div style={{ font: `500 11.5px/1.45 ${FONT.body}`, color: T.muted }}>{s.share}</div>
          </button>)}
        </div>
        <div aria-live="polite" style={{ textAlign: "center", padding: `2px ${SP.lg}px 0`, minHeight: 18, font: `500 12px/1.45 ${FONT.body}`, color: T.muted }}>{hot != null ? <><b style={{ color: T.textSoft || T.text }}>{said[hot].k}:</b> {said[hot].say.toLowerCase().replace("sap", "SAP")}</> : sync ? `As SAP had it on ${day(sync.report_date || sync.captured_at)}` : ""}</div>
      </div>}
    </section>
  );
}
