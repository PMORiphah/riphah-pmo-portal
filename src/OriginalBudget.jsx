// The Original look's budget (23 Dec 2026, PMO): the Budget funnel and its four cards as one piece. A glass funnel runs
// the width of the panel, one ring per step with its figure standing on it; what stays behind at two of the steps falls
// out of the funnel into the card that counts it (Remaining CAPEX, Released not yet paid). On the phone the same glass
// stands upright beside the figures. Dark: the glass is lit from within. Light: daylight through coloured glass.
//
// One scale throughout: the funnel's thickness and the falling sheets' width are amounts. The figures themselves are the
// dashboard's own editable cards, handed in as nodes, so data-kpi, pencils, hover text and drill-downs are untouched.
// The drawing is decoration: aria-hidden. originalGlass.js draws it as living glass (WebGL2: liquid that runs faster where
// the glass narrows, a swell of light from request to payment, vessels in the cards that fill to their share); without
// WebGL2, or once its context is lost, originalGlassStill.js draws the same glass as a still picture on one canvas.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { R, SP, TYPE } from "./theme.js";
import { brandSerif } from "./brandSerif.js";
import { mountGlass } from "./originalGlass.js";
import { paintGlass } from "./originalGlassStill.js";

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

/** The same glass as a still picture, for browsers without WebGL2 (and once the living one has lost its context). */
function StillGlass({ T, scene }) {
  const still = useRef(null), key = JSON.stringify(scene);
  useLayoutEffect(() => { if (scene?.w > 0) paintGlass(still.current, sceneOf(scene)); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const v = scene?.vertical;
  return (
    <div aria-hidden="true" className={v ? "pmo-glass pmo-glass-v" : "pmo-glass"} style={{ position: "absolute", left: 0, top: v ? -scene.oy : 0, width: scene.w, height: scene.H, pointerEvents: "none", zIndex: v ? 2 : 3 }}>
      <canvas ref={still} data-mode={T.mode} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", display: "block" }} />
    </div>
  );
}

/** The living glass, over the whole panel. scene: everything in the panel's own pixels (see sceneOf). */
function LivingGlass({ scene, z, api, on, onFail }) {
  const host = useRef(null), cb = useRef(on); cb.current = on;
  const key = JSON.stringify(scene), ready = scene && scene.w > 0 && scene.end > 0;
  useLayoutEffect(() => {
    const g = mountGlass(host.current, { onBeat: (i) => cb.current.beat(i), onReach: (id) => cb.current.reach(id), onStart: () => cb.current.start(), onFail }); api.current = g;
    return () => { api.current = null; g.destroy(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (ready) api.current?.set(sceneOf(scene)); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={host} aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: "inherit", overflow: "hidden", pointerEvents: "none", zIndex: z }} />;
}
// The wall of the glass follows its bore: a few pixels round the big parts, a hair round a thread.
const wallOf = (h, unit = 1) => { const t = Math.min(1, Math.max(0, (h / unit - 8) / 34)), q = t * t * (3 - 2 * t); return unit < 1 ? 1.35 + 1.5 * q : 2.1 + 2.9 * q; };
const BORE = 3;   // the glass of a step without a budget: thin, and empty
function sceneOf(o) {
  const g = shape(o), cols = o.colors.map(rgb), n = o.gates.length, U = o.unit, wallAt = (h) => wallOf(h, U), dryStep = (i) => !(o.has[i] > 0);
  const seam = (s) => { for (let i = 0; i < n - 1; i++) { const a = o.gates[i + 1] - g.necks[i]; if (s > a && s < o.gates[i + 1]) return Math.sin(((s - a) / g.necks[i]) * Math.PI); } return 0; };
  // where two colours meet they are mixed as light, not as paint
  const glow = (a, b, t) => a.map((v, i) => Math.sqrt(v * v * (1 - t) + b[i] * b[i] * t));
  // stretches no budget has reached: the liquid stops before them, in a rounded end
  const dry = []; for (let i = 0; i < n; i++) if (dryStep(i)) { let j = i; while (j < n - 1 && dryStep(j + 1)) j++; dry.push([i ? o.gates[i] - g.necks[i - 1] * 1.04 : -1e5, j < n - 1 ? o.gates[j + 1] - g.necks[j] * 0.3 : 1e5]); i = j; }
  return { ...o, half: g.half, wallAt, dry, colorAt: (s) => [...g.at(s, (i) => cols[i], glow), seam(s) * 255], arms: o.arms.map((a) => ({ ...a, color: rgb(a.color) })), layers: o.layers.map((l) => ({ ...l, color: rgb(l.color) })), vials: o.vials?.map((v) => ({ ...v, color: rgb(v.color) })), ports: o.ports?.map((v) => ({ ...v, color: rgb(v.color) })),
    gauges: o.gauges?.map((v) => ({ ...v, color: rgb(v.color) })), mouth: o.vertical ? { color: cols[0], dry: dryStep(0) } : null,
    rings: [...o.gates.map((s, i) => [s, i]), ...(o.vertical ? [[o.end - 2, n - 1, 1]] : [])].map(([s, i, tail]) => { const h = g.half(s), R = h + wallAt(h); return { s, h, R, r: R + 1.5 * Math.max(0.7, U), rx: Math.min(9 * Math.max(0.75, U), Math.max(1.8, R * (o.vertical ? 0.17 : 0.115))), bw: Math.max(1, Math.min(2, 0.95 + R * 0.014)) * (o.vertical ? 0.85 : 1), color: cols[i], dry: dryStep(i), hide: o.vertical && !i, tail }; }),
    spans: o.gates.map((s, i) => [i ? s - g.necks[i - 1] * 0.5 : -60, i < n - 1 ? o.gates[i + 1] - g.necks[i] * 0.5 : o.end + 60]) };
}

// How much room a card leaves beside its own words, and where its bar and pencil are (all from the card's own corner).
function roomIn(el) {
  const r = (el.firstElementChild || el).getBoundingClientRect(); if (!(r.width > 0)) return null;
  const track = el.querySelector(".pmo-breathe")?.parentElement, bar = track?.getBoundingClientRect(), pen = el.querySelector("button[aria-label^='Edit']")?.getBoundingClientRect(), range = document.createRange();
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (t) => (!t.data.trim() || t.parentElement.closest("[role=tooltip],[role=dialog]") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  let right = 134, low = r.height - 34; const barY = bar ? bar.top - r.top + bar.height / 2 : r.height - 40;
  for (let t = walk.nextNode(); t; t = walk.nextNode()) { range.selectNodeContents(t); const q = range.getBoundingClientRect(); if (q.top - r.top < barY) right = Math.max(right, q.right - r.left); else low = Math.min(low, q.top - r.top); }
  const n = (v) => Math.round(v);
  return { w: n(r.width), h: n(r.height), right: n(right), low: n(low), bar: bar ? { x: n(bar.left - r.left), y: n(barY), w: n(bar.width) } : null, pen: pen ? { x: n((pen.left + pen.right) / 2 - r.left - 16), y: n((pen.top + pen.bottom) / 2 - r.top - 16), w: 32, h: 32 } : null };
}
const CALM = () => !!window.__PMO_SIM__ || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const TOUCH = typeof window !== "undefined" && !window.matchMedia("(hover: hover)").matches;

const CSS = `
.pmo-glass{animation:pmoGlassIn 1.5s cubic-bezier(.3,.7,.1,1) both}
.pmo-glass-v{animation-name:pmoGlassInV}
@keyframes pmoGlassIn{from{clip-path:inset(-40px 100% -40px 0)}to{clip-path:inset(-40px 0 -40px 0)}}
@keyframes pmoGlassInV{from{clip-path:inset(0 -40px 100% -40px)}to{clip-path:inset(0 -40px 0 -40px)}}
@media (prefers-reduced-motion: reduce){.pmo-glass{animation:none}}
/* a figure waits until the liquid has reached its ring (see reveal) */
[data-funnel] [data-wait]{opacity:0}
[data-funnel] [data-at] .pmo-in{animation:none}
/* the cards stand before the glass starts to fill */
[data-funnel] [data-money-row] .pmo-in{animation-delay:40ms!important}
/* a step's hover text opens upwards, away from the part of the glass that has just lit up */
[data-funnel] [data-tip=up] [role=tooltip]{top:auto!important;bottom:calc(100% + 8px)!important}
[data-funnel] [data-tip=up][data-end] [role=tooltip]{left:auto!important;right:0!important}
/* a card whose share is shown by a lying tube of glass does not show it twice */
[data-funnel] [data-tubed] .pmo-breathe{opacity:0!important}
[data-funnel] [data-tubed] div:has(>.pmo-breathe){background:none!important}
/* the phone's small captions a shade stronger by day: the tab bar's shadow falls on them */
[data-funnel][data-day] [data-at] [data-kpi-label]+div+div,[data-funnel][data-day] [data-at] [data-kpi-label]+button+div+div{color:var(--ob-soft)!important}
/* every figure whole, whatever the width */
[data-funnel] [data-fit] [data-kpi-label]+div,[data-funnel] [data-fit] [data-kpi-label]+button+div{font-size:var(--ob-fs,30px)!important}
[data-funnel] [data-fit2] [data-kpi-label]+div,[data-funnel] [data-fit2] [data-kpi-label]+button+div{font-size:var(--ob-fs2,18px)!important}
[data-funnel][data-narrow] [data-fit] [data-kpi]>div{padding-right:3px!important}
[data-funnel][data-narrow] [data-at] [data-kpi-label]{letter-spacing:.02em!important;font-size:10.5px!important;padding-right:0!important;overflow-wrap:normal!important}
@media (hover:none){[data-funnel][data-narrow] [data-fit] [data-kpi-label]{max-width:92px}[data-funnel][data-narrow] [data-at] button[aria-label^="Edit"]{top:-5px!important;right:-4px!important;transform:scale(.8)!important}[data-funnel][data-narrow] [data-fit2] button[aria-label^="Edit"]{top:-28px!important;transform:scale(.7)!important}}
`;

/**
 * steps: [{ id, m (millions), color, node, label, join? }]; split: { parent, parts:[{ m, color, node }] };
 * cards: [{ id, node, from (step id the amount leaves after), m, color, note }]; insight; aside: [{ col, text }] short notes
 * placed under the glass (col = step index).
 */
export function OriginalBudget({ T, isCompact, title, insight, steps, split, cards, cut, early }) {
  const light = T.mode === "light", n = steps.length;
  const root = useRef(null), rows = useRef([]), [w, setW] = useState(0), [ys, setYs] = useState(null), [hot, setHot] = useState(null), [flat, setFlat] = useState(false), [room, setRoom] = useState(null);
  const api = useRef(null), stack = useRef(null), figs = useRef([]), cardEls = useRef([]);
  const [open, setOpen] = useState(false);
  const wait = !flat && !open && !CALM() ? "" : undefined;   // figures arrive with the liquid; without it they are simply there
  const has = steps.map((s) => s.m), max = Math.max(1e-9, ...steps.map((s) => s.m));
  const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : null);
  const joins = steps.slice(1).map((s, i) => (s.join ? { from: steps[i], of: s.label, ...s.join } : { p: pct(s.m, steps[i].m), from: steps[i], of: s.label }));
  const si = split ? steps.findIndex((s) => s.id === split.parent) : -1;

  useLayoutEffect(() => {
    const el = root.current; if (!el) return undefined;
    const read = () => { setW(el.clientWidth); if (isCompact) setYs((o) => { const v = [...rows.current.slice(0, n).map((r) => r.offsetTop), rows.current[n]?.offsetTop || 0]; return o && o.join() === v.join() ? o : v; }); };
    read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect();
  }, [isCompact, n]);
  // the room the cards leave for a vessel, once their words are laid out (and again when the figures have counted up)
  const sums = cards.map((c) => `${c.id}:${c.m || 0}`).join();
  useLayoutEffect(() => {
    if (!w) return undefined; let gone = false;
    const read = () => { if (gone) return; const v = cards.map((c, i) => (c.from && cardEls.current[i] ? roomIn(cardEls.current[i]) : null)), y = isCompact ? cardEls.current.map((e) => [e?.offsetLeft || 0, e?.offsetTop || 0]) : null, top = stack.current?.offsetTop || 0, next = { v, y, top }; setRoom((o) => (JSON.stringify(o) === JSON.stringify(next) ? o : next)); };
    read(); const t = [setTimeout(read, 500), setTimeout(read, 1700)], ro = new ResizeObserver(read); cardEls.current.forEach((e) => e && ro.observe(e)); if (stack.current) ro.observe(stack.current); document.fonts?.ready?.then(read); return () => { gone = true; ro.disconnect(); t.forEach(clearTimeout); };
  }, [w, sums, isCompact]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { api.current?.hot(hot); }, [hot]);
  // What waits for the liquid is shown when the liquid gets there; a timer makes sure nothing stays hidden.
  const safety = useRef(0);
  const reveal = useCallback((id) => root.current?.querySelectorAll(id ? `[data-at="${id}"][data-wait]` : "[data-wait]").forEach((el) => {
    el.removeAttribute("data-wait"); const at = el.dataset.chip != null ? "translate(-50%,-50%) " : ""; if (CALM()) return;
    el.animate?.([{ opacity: 0, transform: `${at}${at ? "scale(.82)" : "translateY(10px)"}` }, { opacity: 1, transform: at || "none" }], { duration: at ? 420 : 620, easing: "cubic-bezier(.2,.85,.2,1)" });
  }), []);
  const all = useCallback(() => { reveal(); setOpen(true); }, [reveal]);
  useEffect(() => { safety.current = setTimeout(all, 6500); return () => clearTimeout(safety.current); }, [all]);
  // a figure warms in its own colour as the light goes under it
  const beatOf = (i) => {
    const l = figs.current[i]?.querySelector("[data-kpi-label]"); let f = l?.nextElementSibling; if (f?.tagName === "BUTTON") f = f.nextElementSibling; if (!f?.animate) return;
    const c = rgb(steps[i].color), on = light ? `brightness(1.05) drop-shadow(0 3px 9px ${css(c, 0.55)})` : `brightness(1.1) drop-shadow(0 0 9px ${css(c, 0.75)})`, at0 = light ? "brightness(1) drop-shadow(0 0 9px transparent)" : "brightness(1) drop-shadow(0 0 9px transparent)";
    f.animate([{ filter: at0, transform: "none" }, { filter: on, transform: light ? "translateY(-1.5px)" : "none", offset: 0.3 }, { filter: at0, transform: "none" }], { duration: 950, easing: "ease-in-out" });
  };
  const on = { beat: beatOf, reach: reveal, start: () => { clearTimeout(safety.current); safety.current = setTimeout(all, 4600); } };
  // every figure whole: the size that fits the narrowest column, never larger than the card's own
  useLayoutEffect(() => {
    if (!w || isCompact) return undefined; let gone = false; const el = root.current;
    const fit = () => { if (gone) return; for (const [sel, name, size] of [["[data-fit]", "--ob-fs", 30], ["[data-fit2]", "--ob-fs2", 18]]) { let k = 1; el.style.setProperty(name, size + "px"); el.querySelectorAll(`${sel} [data-kpi-label]`).forEach((l) => { let f = l.nextElementSibling; if (f?.tagName === "BUTTON") f = f.nextElementSibling; if (f?.clientWidth > 0) k = Math.min(k, f.clientWidth / (f.scrollWidth + 1)); }); if (k < 1) el.style.setProperty(name, Math.max(12, Math.floor(size * k * 2) / 2) + "px"); } };
    fit(); const t = [setTimeout(fit, 600), setTimeout(fit, 1800)]; document.fonts?.ready?.then(fit); return () => { gone = true; t.forEach(clearTimeout); };
  }, [w, isCompact, has.join()]);
  // its hover text opens upwards where there is room for it above
  const point = (i) => { setHot(i); const el = figs.current[i]; if (!el || TOUCH) return; let sc = el.parentElement; while (sc && !/auto|scroll/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement; const top = sc ? sc.getBoundingClientRect().top : 0; el.toggleAttribute("data-tip", false); if (el.getBoundingClientRect().top - Math.max(0, top) > 84) el.setAttribute("data-tip", "up"); };
  // a card's hover text opens upwards near the foot of the window: the glass there makes room for it
  const looks = useRef([]);
  const pointCard = (i) => {
    looks.current.forEach(clearTimeout); api.current?.card(i, true, null);
    const look = () => { const el = cardEls.current[i], t = el?.querySelector("[role=tooltip]"), b = root.current; if (!t || !b) return; const r = t.getBoundingClientRect(), o = b.getBoundingClientRect(); if (r.top < el.getBoundingClientRect().top) api.current?.card(i, true, { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }); };
    looks.current = [40, 120, 260, 600].map((ms) => setTimeout(look, ms));
  };
  const leaveCard = (i) => { looks.current.forEach(clearTimeout); api.current?.card(i, false); };
  useEffect(() => () => looks.current.forEach(clearTimeout), []);
  // A phone may take the graphics away from a page in the background. The still glass stands in, and the living one is
  // tried again (twice at most) when the page is looked at.
  const tries = useRef(0), again = useRef(null);
  const onFail = useCallback((lost) => {
    setFlat(true); setOpen(true); if (!lost || tries.current >= 2 || again.current) return; tries.current++;
    const back = () => { if (document.hidden) return; again.current?.(); again.current = null; setFlat(false); };
    const t = setTimeout(back, 1500); document.addEventListener("visibilitychange", back);
    again.current = () => { clearTimeout(t); document.removeEventListener("visibilitychange", back); };
  }, []);
  useEffect(() => () => again.current?.(), []);
  useEffect(() => { if (hot == null) return undefined; if (TOUCH) { const t = setTimeout(() => setHot(null), 3200); return () => clearTimeout(t); } const off = () => setHot(null); window.addEventListener("scroll", off, { capture: true, passive: true }); return () => window.removeEventListener("scroll", off, { capture: true }); }, [hot]);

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
  const shareOf = (c) => { const p = steps.find((s) => s.id === c.from)?.m || 0; return p > 0 ? Math.min(1, c.m / p) : 0; };   // of the step it was left behind by

  if (isCompact) {
    const half = 34, unit = half / 78, G = 92, mid = 46, neck = 58, lip = 38, ready = w > 0 && ys && ys[n] > 0;   // lip: the glass ends here, the liquid leaves it as a thread
    const halves = steps.map((s) => (s.m > 0 ? Math.max(1.6, (s.m / max) * half) : BORE * 0.7));
    const gates = ready ? ys.slice(0, n).map((y, i) => y + (i ? 6 : 9)) : [], H = ready ? ys[n] : 0, end = H - lip, oy = room?.top || 0;
    const layers = ready && si >= 0 ? [{ s0: ys[si] + 6, s1: (ys[si + 1] || ys[n]) + 6 - neck * 0.95, parts: split.parts.slice(1).map((p) => ({ h: (p.m / max) * half * 2, color: p.color })) }] : [];
    // In a card this narrow the vessel lies down: a small tube in the place of the card's bar, filled to the same share.
    const tubes = room?.y ? cards.map((c, i) => ({ c, i, r: room.v[i], share: shareOf(c) })).filter((q) => q.r?.bar && q.c.m > 0) : [];
    // what stays behind leaves by a short spout at the neck, as thick as its amount, and falls out of sight
    const spouts = cards.map((c, i) => ({ c, i, k: steps.findIndex((s) => s.id === c.from) })).filter((q) => q.c.from && q.c.m > 0 && q.k >= 0 && q.k < n - 1 && ready).map(({ c, i, k }) => { const sw = Math.max(1, (c.m / max) * half); return { kind: "spout", s0: gates[k + 1] - neck / 2 + 1, x1: Math.max(sw + 5, Math.min(24, mid - halves[k + 1] - sw - 9)), drop: 38, fall: 42, w: sw, color: c.color, card: i, step: k }; });
    const scene = ready && room && { light, vertical: true, unit, w, has, H: Math.max(oy + H + 2, ...tubes.map((q) => room.y[q.i][1] + q.r.bar.y + 12)), oy, top0: 9, end, gates, halves, neck, colors, mid,
      arms: [...spouts, ...(has[n - 1] > 0 ? [{ kind: "fall", x0: mid, x1: mid, y0: oy + end, y1: oy + H - 3, w: halves[n - 1], color: colors[n - 1], step: n - 1 }] : [])], layers: layers.flatMap((p) => p.parts.filter((l) => l.h > 0.3).map((l) => ({ s0: p.s0, s1: p.s1, h: l.h, color: l.color }))), fromOf: steps.map((s) => cards.findIndex((c) => c.from === s.id)),
      pills: joins.map((j, i) => j.p == null ? null : { s: gates[i + 1] - neck / 2, hw: 14, hh: 28 }).filter(Boolean), bubblesTo: gates[2], marks: [...gates.map((s, i) => ({ id: `f${i}`, s: i ? s : 0 })), ...joins.map((_, i) => ({ id: `c${i}`, s: gates[i + 1] - neck / 2 }))],
      gauges: tubes.map((q) => ({ x: room.y[q.i][0] + q.r.bar.x, y: room.y[q.i][1] + q.r.bar.y, w: q.r.bar.w, h: 6.5, level: q.share, card: q.i, color: q.c.color })) };
    return (
      <section data-funnel="" ref={root} data-day={light ? "" : undefined} className="pmo-in" style={{ ...panel, "--ob-soft": T.textSoft, animationDelay: "60ms", paddingBottom: SP.md }}>
        <style>{CSS}</style>
        {header}
        {!flat && w > 0 && <LivingGlass z={2} scene={scene || null} api={api} on={on} onFail={onFail} />}
        <div ref={stack} style={{ position: "relative", marginTop: SP.md }}>
          {steps.map((s, i) => (
            <div key={s.id} ref={(el) => { rows.current[i] = el; figs.current[i] = el; }} onClick={() => setHot(i)} style={{ position: "relative", padding: `0 ${SP.sm}px 14px ${G}px`, minHeight: 84, zIndex: 3 }}>
              {i > 0 && joins[i - 1].p != null && (
                <span data-chip="" data-at={`c${i - 1}`} data-wait={wait} style={{ position: "absolute", left: mid, top: -21, transform: "translate(-50%,-50%)", zIndex: 3 }}>{chip(joins[i - 1])}</span>)}
              <div data-at={`f${i}`} data-wait={wait}>
                {s.node}
                {i === 0 && cut && <div style={{ ...small, padding: `0 ${SP.md}px` }}><span style={strong}>{cut.value}</span> not recommended by DF</div>}
                {i === si && split && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>{split.parts.map((p, k) => <div key={k} style={{ display: "grid", minWidth: 0 }}>{p.node}</div>)}</div>}
                {s.id === "rl" && early && <div style={{ ...small, padding: `0 ${SP.md}px` }}><span style={strong}>{early.value}</span> on {early.text}</div>}
              </div>
            </div>
          ))}
          <div ref={(el) => { rows.current[n] = el; }} style={{ height: 1 }} />
          {flat && scene && <StillGlass T={T} scene={scene} />}
        </div>
        <div style={{ ...small, position: "relative", zIndex: 3, padding: `0 ${SP.lg}px ${SP.sm}px` }}>Thickness of the glass is the amount, one scale for every step.</div>
        <div data-money-row="" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: SP.sm, padding: `0 ${SP.sm}px` }}>
          {cards.map((c, i) => <div key={c.id} ref={(el) => { cardEls.current[i] = el; }} data-tubed={tubes.some((q) => q.i === i) ? "" : undefined} style={{ display: "grid", minWidth: 0 }}>{c.node}</div>)}
        </div>
      </section>
    );
  }

  // Desktop, all in the panel's own pixels.
  const pad = 28, colW = (w - pad * 2) / n, half = 78, top = 296, below = 140, narrow = w > 0 && w < 1000;   // top: the glass's axis; below: axis to the cards
  const neck = colW * 0.5, gap = SP.md, cardW = (w - pad * 2 - gap * 3) / 4;
  const gates = steps.map((_, i) => pad + 14 + i * colW), halves = steps.map((s) => (s.m > 0 ? Math.max(1.5, (s.m / max) * half) : BORE)), outer = halves.map((h) => h + wallOf(h));
  const cardsTop = top + half + below;
  const drops = cards.map((c, i) => ({ c, i })).filter(({ c }) => c.from && c.m > 0).map(({ c, i }) => {
    const g = gates[steps.findIndex((s) => s.id === c.from) + 1], x0 = g - neck * 0.5, dw = Math.max(2.4, (c.m / max) * half * 2), l = pad + i * (cardW + gap), r = room?.v[i];
    // the vessel stands in the card, right of its words and clear of the pencil's corner; a small amount gets a smaller one.
    // Where there is no room for it the card's own bar becomes a lying tube, filled to the same share.
    const big = dw > 12 ? 27 : 22, need = Math.max(14, dw / 2 + 5), fits = (right) => (r?.bar ? Math.min(big, (right - r.right - 12) / 2 - 4) : 0), right = fits(cardW - 30) >= need + 1 ? cardW - 30 : cardW - 18, a = fits(right), vial = a >= need ? { a, x: l + right - 4 - a, top: 38, floor: r.bar.y - 22 } : null;
    return { i, x0, vial, bar: r?.bar, pen: r?.pen, l, share: shareOf(c), x1: vial ? vial.x : Math.max(l + dw / 2 + 18, Math.min(x0, l + cardW - dw / 2 - 18)), w: dw, color: c.color };
  });
  const layers = si >= 0 ? [{ s0: gates[si], s1: (gates[si + 1] || w) - neck * 0.98, parts: split.parts.slice(1).map((p) => ({ h: (p.m / max) * half * 2, color: p.color })) }] : [];
  const under = top + Math.max(...outer.slice(si)) + 30, vd = drops.filter((d) => d.vial), td = drops.filter((d) => !d.vial && d.bar), BASE = 7;
  const scene = w > 0 && { light, vertical: false, unit: 1, w, has, H: Math.max(cardsTop + 24, ...vd.map((d) => cardsTop + d.vial.floor + BASE + 16), ...td.map((d) => cardsTop + d.bar.y + 12)), end: w, gates, halves, neck, colors, mid: top, fromOf: steps.map((s) => cards.findIndex((c) => c.from === s.id)),
    arms: drops.map((d) => ({ x0: d.x0, x1: d.x1, y1: cardsTop, w: d.w / 2, color: d.color, card: d.i, bend: si >= 0 && d.x1 > gates[si] - 30 && d.x1 < (gates[si + 1] || w) ? under + 34 : 0 })), layers: layers.flatMap((p) => p.parts.filter((l) => l.h > 0.3).map((l) => ({ s0: p.s0, s1: p.s1, h: l.h, color: l.color }))),
    pills: joins.map((j, i) => j.p == null ? null : { s: gates[i + 1] - neck * 0.5, hw: 29, hh: 14 }).filter(Boolean), bubblesTo: gates[2] + 30,
    marks: [...gates.map((s, i) => ({ id: `f${i}`, s: i ? s : 0 })), ...joins.map((_, i) => ({ id: `c${i}`, s: gates[i + 1] - neck * 0.5 })), { id: "split", s: gates[Math.max(0, si)] + 34 }, { id: "cut", s: gates[1] - neck }, { id: "early", s: gates[3] + 20 }],
    pools: [],
    vials: vd.map((d) => ({ at: cardsTop, arm: drops.indexOf(d), card: d.i, x: d.vial.x, a: d.vial.a, w: d.w / 2, wall: 3.4, base: BASE, port: 0, top: d.vial.top, floor: d.vial.floor, level: d.share, color: d.color })),
    ports: drops.map((d, k) => ({ x: d.x1, y: cardsTop, w: d.w / 2, color: d.color, arm: k, card: d.i })),
    gauges: td.map((d) => ({ x: d.l + d.bar.x, y: cardsTop + d.bar.y, w: d.bar.w, h: 6.5, level: d.share, card: d.i, color: d.color })),
    holes: vd.filter((d) => d.pen).map((d) => ({ card: d.i, x: d.l + d.pen.x, y: cardsTop + d.pen.y, w: d.pen.w, h: d.pen.h, always: TOUCH })) };
  return (
    <section data-funnel="" ref={root} data-narrow={narrow ? "" : undefined} className="pmo-in" style={{ ...panel, animationDelay: "60ms", minHeight: cardsTop + 150 }}>
      <style>{CSS}</style>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0 }}>{header}</div>
      {w > 0 && <>
        {flat ? <StillGlass T={T} scene={scene} /> : <LivingGlass z={3} scene={scene} api={api} on={on} onFail={onFail} />}
        {steps.map((s, i) => (
          <div key={`g${s.id}`} aria-hidden="true" onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(null)} onClick={() => figs.current[i]?.querySelector("[data-kpi]")?.click()}
            style={{ position: "absolute", left: i ? gates[i] - neck * 0.5 : 0, right: i < n - 1 ? w - gates[i + 1] + neck * 0.5 : 0, top: top - outer[i] - 4, height: 2 * (outer[i] + 4), zIndex: 3, cursor: "pointer" }} />
        ))}
        {steps.map((s, i) => (
          <div key={s.id} ref={(el) => { figs.current[i] = el; }} data-at={`f${i}`} data-wait={wait} data-fit="" data-end={i === n - 1 ? "" : undefined} onMouseEnter={() => point(i)} onMouseLeave={() => setHot(null)} style={{ position: "absolute", left: pad + i * colW - (narrow ? 5 : 0), width: colW - (narrow ? 3 : 8), bottom: `calc(100% - ${top - outer[i] - 10}px)`, display: "flex", zIndex: hot === i ? 6 : 4 }}>{s.node}</div>
        ))}
        {joins.map((j, i) => j.p == null ? null : (
          <div key={i} data-chip="" data-at={`c${i}`} data-wait={wait} style={{ position: "absolute", left: gates[i + 1] - neck * 0.5, top, transform: "translate(-50%,-50%)", zIndex: 5 }}>{chip(j)}</div>
        ))}
        {si >= 0 && (
          <div data-at="split" data-wait={wait} data-fit2="" style={{ position: "absolute", left: gates[si] - (narrow ? 20 : 14), top: under, width: colW + (narrow ? 14 : 6), zIndex: 4 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>{split.parts.map((p, k) => <div key={k} style={{ display: "grid", minWidth: 0 }}>{p.node}</div>)}</div>
          </div>
        )}
        {cut && (
          <div data-at="cut" data-wait={wait} style={{ position: "absolute", left: pad + 12, top: top + outer[0] + 38, width: (drops[0] ? Math.min(drops[0].x0, drops[0].x1) - drops[0].w / 2 : gates[2] - neck) - pad - 30, zIndex: 4, ...small }}>
            <span style={strong}>{cut.value}</span> of the request was not recommended by DF.<br />Thickness is the amount, one scale throughout.
          </div>
        )}
        {early && (
          <div data-at="early" data-wait={wait} style={{ position: "absolute", left: gates[3], top: under + 12, width: colW * 0.66, zIndex: 4, ...small }}><span style={strong}>{early.value}</span> on {early.text}</div>
        )}
      </>}
      <div data-money-row="" style={{ position: "relative", zIndex: 2, marginTop: cardsTop, padding: `0 ${pad}px ${pad - 6}px`, display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap }}>
        {cards.map((c, i) => <div key={c.id} ref={(el) => { cardEls.current[i] = el; }} data-tubed={td.some((d) => d.i === i) ? "" : undefined} onMouseEnter={() => pointCard(i)} onMouseLeave={() => leaveCard(i)} onFocus={() => api.current?.card(i, true)} onBlur={() => api.current?.card(i, false)} style={{ display: "grid", minWidth: 0 }}>{c.node}</div>)}
      </div>
    </section>
  );
}
