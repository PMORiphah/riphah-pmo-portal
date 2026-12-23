// The Original look's budget (23 Dec 2026, PMO): the Budget funnel and its four cards as one piece. A glass funnel runs
// the width of the panel, one ring per step with its figure standing on it; what stays behind at two of the steps falls
// out of the funnel into the card that counts it (Remaining CAPEX, Released not yet paid). On the phone the same glass
// stands upright beside the figures. Dark: the glass is lit from within. Light: daylight through coloured glass.
//
// One scale throughout: the funnel's thickness and the falling sheets' width are amounts. The figures themselves are the
// dashboard's own editable cards, handed in as nodes, so data-kpi, pencils, hover text and drill-downs are untouched.
// The drawing is decoration: aria-hidden, two canvases (a still picture, and a light layer that rests off screen).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { R, SP, TYPE } from "./theme.js";
import { brandSerif } from "./brandSerif.js";

const rgb = (hex) => { const n = parseInt(String(hex).replace("#", "").slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);

// The funnel along one axis: s = distance along it, half(s) = half its thickness. gates = where each step starts.
function shape({ gates, end, halves, neck }) {
  const n = gates.length, necks = gates.slice(1).map((g, i) => Math.min(neck, (g - gates[i]) * 0.55));
  const seg = (s) => { let i = 0; while (i < n - 1 && s >= gates[i + 1]) i++; return i; };
  const at = (s, pick, blend) => {
    const i = seg(s); if (i === n - 1) return pick(i);
    const a = gates[i + 1] - necks[i]; if (s <= a) return pick(i);
    return blend(pick(i), pick(i + 1), ease((s - a) / necks[i]));
  };
  return { end, necks, half: (s) => at(s, (i) => halves[i], (a, b, t) => a + (b - a) * t), at };
}

function paintStill(ctx, g, o) {
  const { colors, light, vertical, len, thick, mid } = o;
  const step = 2, W = Math.ceil(len);
  const outline = (grow = 0, dy = 0) => {
    ctx.beginPath(); ctx.moveTo(0, mid + dy - g.half(0) - grow);
    for (let s = 0; s <= W; s += step) ctx.lineTo(s, mid + dy - g.half(s) - grow);
    for (let s = W; s >= 0; s -= step) ctx.lineTo(s, mid + dy + g.half(s) + grow);
    ctx.closePath();
  };
  const along = (alpha, tone = (c) => c) => {
    const gr = ctx.createLinearGradient(0, 0, len, 0);
    for (let k = 0; k <= 40; k++) gr.addColorStop(k / 40, css(tone(g.at((k / 40) * len, (i) => colors[i], mix)), alpha));
    return gr;
  };

  // 1 · Light around the glass: the shape drawn very small and enlarged is a soft blur every browser can do.
  const k = 1 / 14, sm = document.createElement("canvas"); sm.width = Math.max(4, Math.ceil(len * k)); sm.height = Math.max(4, Math.ceil(thick * k));
  const sc = sm.getContext("2d"); sc.scale(k, k); const keep = ctx; ctx = sc;
  outline(light ? 2 : vertical ? 3 : 10); sc.fillStyle = along(1); sc.fill();
  if (vertical) { sc.globalCompositeOperation = "destination-in"; const f = sc.createLinearGradient(0, 0, len, 0); f.addColorStop(0, "transparent"); f.addColorStop(0.12, "#000"); f.addColorStop(0.9, "#000"); f.addColorStop(1, "transparent"); sc.fillStyle = f; sc.fillRect(0, 0, len, thick); }
  ctx = keep;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  if (light) { ctx.globalAlpha = 0.34; ctx.drawImage(sm, -14, vertical ? 9 : 24, len + 28, thick); ctx.globalAlpha = 0.16; ctx.drawImage(sm, -14, vertical ? 14 : 44, len + 28, thick); }
  else { ctx.globalAlpha = vertical ? 0.36 : 0.5; ctx.drawImage(sm, -14, 0, len + 28, thick); }
  ctx.globalAlpha = 1;

  // 2 · What stays behind: sheets of the same glass falling to their cards, as wide as the amount.
  for (const d of o.drops) {
    const c = d.color, y0 = mid, y1 = d.to, x0 = d.x0, x1 = d.x1, w = Math.max(3, d.w) / 2, m = (y0 + y1) / 2 + 14;
    const gr = ctx.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, css(c, light ? 0.62 : 0.6)); gr.addColorStop(0.45, css(c, light ? 0.42 : 0.4)); gr.addColorStop(1, css(c, light ? 0.2 : 0.16));
    const lip = Math.min(16, 6 + w * 0.5), y2 = mid + g.half(x0 + w + lip) - 3;
    const side = (sg, up) => { const a = [[x0 + sg * (w + lip), y2], [x0 + sg * w, y2 + lip * 1.5]];
      if (up) { ctx.lineTo(x1 + sg * w, y1); ctx.bezierCurveTo(x1 + sg * w, m - 10, a[1][0], m, a[1][0], a[1][1]); ctx.quadraticCurveTo(a[1][0], y2 + 2, a[0][0], a[0][1]); }
      else { ctx.moveTo(a[0][0], a[0][1]); ctx.quadraticCurveTo(a[1][0], y2 + 2, a[1][0], a[1][1]); ctx.bezierCurveTo(a[1][0], m, x1 + sg * w, m - 10, x1 + sg * w, y1); } };
    ctx.beginPath(); side(-1); side(1, true); ctx.closePath(); ctx.save(); ctx.fillStyle = gr; ctx.fill(); ctx.clip();
    // one broad fold of light down the sheet
    const fold = ctx.createLinearGradient(x0 - w, 0, x0 + w, 0), wh = (q) => css([255, 255, 255], q);
    fold.addColorStop(0, wh(light ? 0.5 : 0.16)); fold.addColorStop(0.12, wh(0)); fold.addColorStop(0.34, wh(light ? 0.55 : 0.24)); fold.addColorStop(0.62, wh(0)); fold.addColorStop(0.9, wh(0)); fold.addColorStop(1, wh(light ? 0.4 : 0.14));
    if (w > 6 && Math.abs(x1 - x0) < 6) { ctx.fillStyle = fold; ctx.fillRect(x0 - w, y0, w * 2, y1 - y0); }
    ctx.restore();
    ctx.strokeStyle = css(light ? mix(c, [10, 30, 60], 0.1) : mix(c, [255, 255, 255], 0.35), light ? 0.34 : 0.34); ctx.lineWidth = 1;
    ctx.beginPath(); side(-1); ctx.stroke(); ctx.beginPath(); side(1); ctx.stroke();
    const land = ctx.createLinearGradient(x1 - w - 46, 0, x1 + w + 46, 0); land.addColorStop(0, css(c, 0)); land.addColorStop(0.5, css(light ? c : mix(c, [255, 255, 255], 0.4), 0.95)); land.addColorStop(1, css(c, 0));
    ctx.fillStyle = land; ctx.fillRect(x1 - w - 46, y1 - 2, w * 2 + 92, 2);
  }

  // 3 · The far half of each ring, then the glass itself.
  const ring = (s, i, front) => {
    const h = g.half(s) + (vertical ? 3 : 5), rx = Math.min(vertical ? 6 : 13, Math.max(3.5, h * 0.16)), c = colors[i];
    ctx.beginPath(); ctx.ellipse(s, mid, rx, h, 0, front ? Math.PI / 2 : -Math.PI / 2, front ? Math.PI * 1.5 : Math.PI / 2);
    const gr = ctx.createLinearGradient(0, mid - h, 0, mid + h), hi = mix(c, [255, 255, 255], light ? 0.5 : 0.75), lo = mix(c, light ? [20, 40, 70] : [4, 12, 28], light ? 0.3 : 0.4);
    gr.addColorStop(0, css(hi, front ? 1 : 0.7)); gr.addColorStop(0.35, css(c, front ? 1 : 0.55)); gr.addColorStop(0.72, css(lo, front ? 1 : 0.5)); gr.addColorStop(1, css(hi, front ? 0.9 : 0.5));
    ctx.strokeStyle = gr; ctx.lineWidth = front ? (vertical ? 2 : 2.6) : 1.6; ctx.stroke();
  };
  o.gates.forEach((s, i) => ring(s, i, false));
  outline(); ctx.fillStyle = along(light ? 0.78 : 0.74, (c) => (light ? mix(c, [255, 255, 255], 0.12) : mix(c, [6, 20, 44], 0.16))); ctx.fill();

  // Approved, by budget type: the parts as layers of the same glass, on the same scale.
  for (const p of o.layers) {
    ctx.save(); outline(); ctx.clip(); let y = mid + g.half(p.s0 + 2);
    for (const l of p.parts) { const h = l.h; y -= h; if (h > 0.3) { ctx.fillStyle = css(l.color, light ? 0.85 : 0.9); ctx.fillRect(p.s0, y, p.s1 - p.s0, h); ctx.fillStyle = css([255, 255, 255], 0.55); ctx.fillRect(p.s0, y - 0.5, p.s1 - p.s0, 1); } }
    ctx.restore();
  }

  // 4 · Roundness: one column of light and shade, stretched to the thickness at every point.
  const tone = document.createElement("canvas"); tone.width = 1; tone.height = 256; const tc = tone.getContext("2d");
  const v = tc.createLinearGradient(0, 0, 0, 256), wht = (a) => css([255, 255, 255], a), drk = (a) => css(light ? [40, 60, 110] : [2, 8, 22], a);
  (light ? [[0, wht(0.9)], [0.05, wht(0.35)], [0.14, wht(0.12)], [0.24, wht(0.62)], [0.33, wht(0.5)], [0.46, wht(0.04)], [0.7, drk(0.03)], [0.9, drk(0.12)], [0.965, wht(0.3)], [1, wht(0.55)]]
    : [[0, wht(0.6)], [0.05, wht(0.12)], [0.15, wht(0.04)], [0.25, wht(0.36)], [0.33, wht(0.24)], [0.46, wht(0)], [0.68, drk(0.34)], [0.9, drk(0.62)], [0.965, wht(0.1)], [1, wht(0.32)]])
    .forEach(([p, c]) => v.addColorStop(p, c));
  tc.fillStyle = v; tc.fillRect(0, 0, 1, 256);
  for (let s = 0; s < W; s += 1) { const h = g.half(s); ctx.drawImage(tone, 0, 0, 1, 256, s, mid - h, 1.02, 2 * h); }

  // 5 · A fine bright rim, and the near half of each ring.
  ctx.lineWidth = 1; ctx.strokeStyle = along(light ? 0.9 : 0.85, (c) => mix(c, light ? [20, 50, 90] : [255, 255, 255], light ? 0.12 : 0.4));
  for (const sg of [-1, 1]) { ctx.beginPath(); for (let s = 0; s <= W; s += step) ctx[s ? "lineTo" : "moveTo"](s, mid + sg * g.half(s)); ctx.stroke(); }
  o.gates.forEach((s, i) => ring(s, i, true));
}

/** The drawing: a still canvas, and over it a light canvas (threads of light along the glass, and the pointer's glow). */
function Glass({ T, box, vertical, gates, end, halves, neck, colors, drops, layers, mid, thick, hot }) {
  const still = useRef(null), moving = useRef(null), wrap = useRef(null), hotRef = useRef(hot);
  hotRef.current = hot;
  const light = T.mode === "light";
  const key = JSON.stringify([light, box, vertical, gates, end, halves, neck, colors, drops, layers, mid, thick]);
  useLayoutEffect(() => {
    if (!(box.w > 0 && box.h > 0)) return undefined;
    const dpr = Math.min(2, window.devicePixelRatio || 1), reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cols = colors.map(rgb), g = shape({ gates, end, halves, neck }), len = end;
    const prep = (el) => { el.width = Math.round(box.w * dpr); el.height = Math.round(box.h * dpr); const c = el.getContext("2d"); vertical ? c.setTransform(0, dpr, dpr, 0, 0, 0) : c.setTransform(dpr, 0, 0, dpr, 0, 0); return c; };
    paintStill(prep(still.current), g, { colors: cols, light, vertical, len, thick, mid, gates, layers: layers.map((p) => ({ ...p, parts: p.parts.map((l) => ({ ...l, color: rgb(l.color) })) })), drops: drops.map((d) => ({ ...d, color: rgb(d.color) })) });
    const ctx = prep(moving.current);
    if (reduced) return undefined;

    const N = vertical ? 7 : 16, seed = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
    const threads = Array.from({ length: N }, (_, i) => ({ r: ((i + 0.5) / N) * 1.7 - 0.85 + (seed(i, 1) - 0.5) * 0.06, v: (0.034 + seed(i, 2) * 0.03) * (vertical ? 1.3 : 1), p: seed(i, 3), l: 0.1 + seed(i, 4) * 0.12, a: 0.35 + seed(i, 5) * 0.5 }));
    const ptr = { x: -1, y: -1, on: 0, to: 0 };
    let raf = 0, last = 0, seen = false, sum = 0;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(60, now - last); if (dt < 15) return; last = now; sum += dt / 1000;
      ctx.clearRect(0, 0, len, thick);
      ctx.globalCompositeOperation = light ? "source-over" : "lighter"; ctx.lineCap = "butt";
      for (const t of threads) {
        const head = ((t.p + sum * t.v) % 1.25) * len, tail = head - t.l * len; if (tail > len) continue;
        const a = Math.max(0, tail), b = Math.min(len, head); if (b - a < 4) continue;
        const M = 18, yAt = (s) => mid + t.r * (g.half(s) - 1) + Math.sin(s * 0.012 + t.p * 9 + sum * 0.5) * g.half(s) * 0.035; let px = a, py = yAt(a);
        for (let j = 1; j <= M; j++) {
          const s = a + ((b - a) * j) / M, y = yAt(s), q = (s - tail) / (head - tail);
          ctx.strokeStyle = `rgba(255,255,255,${(Math.sin(q * Math.PI) * t.a * (light ? 0.85 : 0.42)).toFixed(3)})`; ctx.lineWidth = Math.min(1.6, 0.5 + g.half(s) * 0.02);
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(s, y); ctx.stroke(); px = s; py = y;
        }
      }
      // the pointer carries a small lamp along the glass
      ptr.on += (ptr.to - ptr.on) * 0.12;
      const hotAt = hotRef.current; let lx = ptr.x, on = ptr.on;
      if (hotAt != null && ptr.to < 0.5) { lx = (gates[hotAt] + (gates[hotAt + 1] || end)) / 2; on = 0.9; }
      if (on > 0.02 && lx >= 0) {
        const h = g.half(lx), R2 = Math.max(60, h * 1.9), gr = ctx.createRadialGradient(lx, mid - h * 0.3, 0, lx, mid - h * 0.3, R2);
        gr.addColorStop(0, css([255, 255, 255], (light ? 0.5 : 0.34) * on)); gr.addColorStop(1, css([255, 255, 255], 0));
        ctx.save(); ctx.beginPath(); for (let s = Math.max(0, lx - R2); s <= Math.min(len, lx + R2); s += 4) ctx.lineTo(s, mid - g.half(s)); for (let s = Math.min(len, lx + R2); s >= Math.max(0, lx - R2); s -= 4) ctx.lineTo(s, mid + g.half(s)); ctx.clip();
        ctx.fillStyle = gr; ctx.fillRect(lx - R2, mid - h - 4, R2 * 2, h * 2 + 8); ctx.restore();
      }
    };
    const run = () => { const want = seen && !document.hidden; if (want && !raf) { last = 0; raf = requestAnimationFrame(frame); } if (!want && raf) { cancelAnimationFrame(raf); raf = 0; } };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }); io.observe(wrap.current);
    const host = wrap.current.parentElement;
    const mv = (e) => { if (e.pointerType !== "mouse") return; const b = wrap.current.getBoundingClientRect(); ptr.x = vertical ? e.clientY - b.top : e.clientX - b.left; ptr.to = 1; };
    const lv = () => { ptr.to = 0; };
    host.addEventListener("pointermove", mv); host.addEventListener("pointerleave", lv); document.addEventListener("visibilitychange", run);
    return () => { cancelAnimationFrame(raf); io.disconnect(); host.removeEventListener("pointermove", mv); host.removeEventListener("pointerleave", lv); document.removeEventListener("visibilitychange", run); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const cv = { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", display: "block", pointerEvents: "none" };
  return (
    <div ref={wrap} aria-hidden="true" className={vertical ? "pmo-glass pmo-glass-v" : "pmo-glass"} style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, pointerEvents: "none" }}>
      <canvas ref={still} style={cv} /><canvas ref={moving} style={cv} />
    </div>
  );
}

const CSS = `
.pmo-glass{animation:pmoGlassIn 1.5s cubic-bezier(.3,.7,.1,1) both}
.pmo-glass-v{animation-name:pmoGlassInV}
@keyframes pmoGlassIn{from{clip-path:inset(-40px 100% -40px 0)}to{clip-path:inset(-40px 0 -40px 0)}}
@keyframes pmoGlassInV{from{clip-path:inset(0 -40px 100% -40px)}to{clip-path:inset(0 -40px 0 -40px)}}
.pmo-ob-chip{animation:pmoObChip .5s cubic-bezier(.2,.9,.2,1) both}
@keyframes pmoObChip{from{opacity:0;transform:translate(-50%,-50%) scale(.8)}to{opacity:1;transform:translate(-50%,-50%)}}
@media (prefers-reduced-motion: reduce){.pmo-glass,.pmo-ob-chip{animation:none}}
`;

/**
 * steps: [{ id, m (millions), color, node, label, join? }]; split: { parent, parts:[{ m, color, node }] };
 * cards: [{ id, node, from (step id the amount leaves after), m, color, note }]; insight; aside: [{ col, text }] short notes
 * placed under the glass (col = step index).
 */
export function OriginalBudget({ T, isCompact, title, insight, steps, split, cards, cut, early }) {
  const light = T.mode === "light", n = steps.length;
  const root = useRef(null), rows = useRef([]), [w, setW] = useState(0), [ys, setYs] = useState(null), [hot, setHot] = useState(null);
  const max = Math.max(1e-9, ...steps.map((s) => s.m));
  const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : null);
  const joins = steps.slice(1).map((s, i) => (s.join ? { from: steps[i], of: s.label, ...s.join } : { p: pct(s.m, steps[i].m), from: steps[i], of: s.label }));
  const si = split ? steps.findIndex((s) => s.id === split.parent) : -1;

  useLayoutEffect(() => {
    const el = root.current; if (!el) return undefined;
    const read = () => { setW(el.clientWidth); if (isCompact) setYs((o) => { const v = [...rows.current.slice(0, n).map((r) => r.offsetTop), rows.current[n]?.offsetTop || 0]; return o && o.join() === v.join() ? o : v; }); };
    read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect();
  }, [isCompact, n]);
  useEffect(() => { if (hot == null) return undefined; const off = () => setHot(null); window.addEventListener("scroll", off, { capture: true, passive: true }); return () => window.removeEventListener("scroll", off, { capture: true }); }, [hot]);

  const panel = {
    position: "relative", borderRadius: R.lg, border: `1px solid ${T.border}`, boxShadow: light ? "0 1px 0 #fff inset, 0 18px 44px -24px rgba(16,42,71,.34), 0 2px 6px rgba(16,42,71,.05)" : `0 1px 0 rgba(255,255,255,.07) inset, ${T.shadow}`,
    background: light
      ? "linear-gradient(180deg, #FFFFFF 0%, #FBFCFE 46%, #EFF4FA 100%)"
      : "radial-gradient(90% 70% at 18% 38%, rgba(224,169,74,.045), transparent 60%), radial-gradient(70% 70% at 55% 42%, rgba(43,140,200,.07), transparent 62%), radial-gradient(60% 60% at 92% 40%, rgba(139,124,226,.10), transparent 60%), linear-gradient(180deg, #0E2140 0%, #0A182F 48%, #081325 100%)",
  };
  const chip = (j, long) => j.p == null ? null : (
    <span title={j.title || `${j.of[0].toUpperCase()}${j.of.slice(1)} is ${j.p}% of ${j.from.label}`} style={{ display: "inline-block", whiteSpace: "nowrap", padding: "4px 11px", borderRadius: R.pill,
      fontSize: 13, lineHeight: 1.25, fontWeight: 650, fontVariantNumeric: "tabular-nums", color: light ? "#102A47" : "#F3F7FD",
      background: light ? "rgba(255,255,255,.96)" : "rgba(7,17,35,.9)", border: `1px solid ${light ? "rgba(16,42,71,.14)" : "rgba(255,255,255,.2)"}`, boxShadow: light ? "0 6px 16px -6px rgba(16,42,71,.35)" : "0 6px 18px -6px rgba(0,0,0,.7)" }}>
      {j.p}%{long ? ` of ${j.from.label}` : ""}
    </span>
  );
  const small = { ...TYPE.caption, fontSize: 12.5, lineHeight: 1.5, color: T.muted };
  const strong = { color: T.text, fontWeight: 650, fontVariantNumeric: "tabular-nums" };
  const header = (
    <div style={{ padding: isCompact ? `${SP.lg}px ${SP.lg}px 0` : "22px 28px 0" }}>
      <div style={{ fontFamily: brandSerif(), fontSize: isCompact ? 20 : 23, fontWeight: 600, lineHeight: 1.25, color: T.text }}>{title}</div>
      <div style={{ ...TYPE.bodySm, fontSize: 13.5, color: T.textSoft, marginTop: 4, lineHeight: 1.5 }}>{insight}</div>
    </div>
  );
  const colors = steps.map((s) => s.color);

  if (isCompact) {
    const half = 34, G = 92, ready = w > 0 && ys && ys[n] > 0;
    const halves = steps.map((s) => Math.max(2, (s.m / max) * half));
    return (
      <section data-funnel="" ref={root} className="pmo-in" style={{ ...panel, animationDelay: "160ms", paddingBottom: SP.md }}>
        <style>{CSS}</style>
        {header}
        <div style={{ position: "relative", marginTop: SP.md }}>
          {steps.map((s, i) => (
            <div key={s.id} ref={(el) => { rows.current[i] = el; }} style={{ position: "relative", padding: `0 ${SP.sm}px 14px ${G}px`, minHeight: 84 }}>
              {i > 0 && joins[i - 1].p != null && (
                <span className="pmo-ob-chip" style={{ position: "absolute", left: 46, top: -21, transform: "translate(-50%,-50%)", zIndex: 3, animationDelay: `${500 + i * 160}ms` }}>{chip(joins[i - 1])}</span>)}
              {s.node}
              {i === 0 && cut && <div style={{ ...small, padding: `0 ${SP.md}px` }}><span style={strong}>{cut.value}</span> not recommended by DF</div>}
              {i === si && split && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>{split.parts.map((p, k) => <div key={k} style={{ display: "grid", minWidth: 0 }}>{p.node}</div>)}</div>}
              {s.id === "rl" && early && <div style={{ ...small, padding: `0 ${SP.md}px` }}><span style={strong}>{early.value}</span> on {early.text}</div>}
            </div>
          ))}
          <div ref={(el) => { rows.current[n] = el; }} style={{ height: 1 }} />
          {ready && <Glass T={T} vertical box={{ x: 0, y: 0, w: G, h: ys[n] }} gates={ys.slice(0, n).map((y, i) => y + (i ? 6 : 8))} end={ys[n]} halves={halves} neck={58} colors={colors} drops={[]} mid={46} thick={G}
            layers={si >= 0 ? [{ s0: ys[si] + 6, s1: (ys[si + 1] || ys[n]) + 6 - 58 * 0.95, parts: split.parts.slice(1).map((p) => ({ h: (p.m / max) * half * 2, color: p.color })) }] : []} />}
        </div>
        <div style={{ ...small, padding: `0 ${SP.lg}px ${SP.sm}px` }}>Thickness of the glass is the amount, one scale for every step.</div>
        <div data-money-row="" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: SP.sm, padding: `0 ${SP.sm}px` }}>
          {cards.map((c) => <div key={c.id} style={{ display: "grid", minWidth: 0 }}>{c.node}</div>)}
        </div>
      </section>
    );
  }

  // Desktop, all in the panel's own pixels.
  const pad = 28, colW = (w - pad * 2) / n, half = 78, top = 288, below = 118;   // top: the glass's axis; below: axis to the cards
  const neck = colW * 0.5, gap = SP.md, cardW = (w - pad * 2 - gap * 3) / 4;
  const gates = steps.map((_, i) => pad + 14 + i * colW), halves = steps.map((s) => Math.max(2.5, (s.m / max) * half));
  const cardsTop = top + half + below, thick = cardsTop + 2;
  const drops = cards.map((c, i) => ({ c, i })).filter(({ c }) => c.from && c.m > 0).map(({ c, i }) => {
    const g = gates[steps.findIndex((s) => s.id === c.from) + 1], x0 = g - neck * 0.5, dw = Math.max(3, (c.m / max) * half * 2), l = pad + i * (cardW + gap);
    return { x0, x1: Math.max(l + dw / 2 + 18, Math.min(x0, l + cardW - dw / 2 - 18, g - dw / 2 - 16)), w: dw, to: cardsTop, color: c.color };
  });
  const layers = si >= 0 ? [{ s0: gates[si], s1: (gates[si + 1] || w) - neck * 0.98, parts: split.parts.slice(1).map((p) => ({ h: (p.m / max) * half * 2, color: p.color })) }] : [];
  const under = top + Math.max(...halves.slice(si)) + 26;
  return (
    <section data-funnel="" ref={root} className="pmo-in" style={{ ...panel, animationDelay: "160ms", minHeight: cardsTop + 150 }}>
      <style>{CSS}</style>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0 }}>{header}</div>
      {w > 0 && <>
        <Glass T={T} box={{ x: 0, y: 0, w, h: thick }} gates={gates} end={w} halves={halves} neck={neck} colors={colors} drops={drops} layers={layers} mid={top} thick={thick} hot={hot} />
        {steps.map((s, i) => (
          <div key={s.id} onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(null)} style={{ position: "absolute", left: pad + i * colW, width: colW - 8, bottom: `calc(100% - ${top - halves[i] - 12}px)`, display: "flex", zIndex: hot === i ? 6 : 4 }}>{s.node}</div>
        ))}
        {joins.map((j, i) => j.p == null ? null : (
          <div key={i} className="pmo-ob-chip" style={{ position: "absolute", left: gates[i + 1] - neck * 0.5, top, transform: "translate(-50%,-50%)", zIndex: 5, animationDelay: `${500 + i * 190}ms` }}>{chip(j)}</div>
        ))}
        {si >= 0 && (
          <div style={{ position: "absolute", left: gates[si] - 14, top: under, width: colW + 6, zIndex: 4 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>{split.parts.map((p, k) => <div key={k} style={{ display: "grid", minWidth: 0 }}>{p.node}</div>)}</div>
          </div>
        )}
        {cut && (
          <div style={{ position: "absolute", left: pad + 12, top: top + halves[0] + 40, width: (drops[0] ? Math.min(drops[0].x0, drops[0].x1) - drops[0].w / 2 : gates[2] - neck) - pad - 30, ...small }}>
            <span style={strong}>{cut.value}</span> of the request was not recommended by DF.<br />Thickness is the amount, one scale throughout.
          </div>
        )}
        {early && (
          <div style={{ position: "absolute", left: gates[3] + 0, top: under + 12, width: colW * 0.66, ...small }}><span style={strong}>{early.value}</span> on {early.text}</div>
        )}
      </>}
      <div data-money-row="" style={{ position: "relative", zIndex: 3, marginTop: cardsTop, padding: `0 ${pad}px ${pad - 6}px`, display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap }}>
        {cards.map((c) => <div key={c.id} style={{ display: "grid", minWidth: 0 }}>{c.node}</div>)}
      </div>
    </section>
  );
}
