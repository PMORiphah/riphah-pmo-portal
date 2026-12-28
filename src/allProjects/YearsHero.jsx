// The top of All Projects: the growing river (27 Dec 2026, PMO). Time runs from the first year to this one. Each year's
// projects join as a stream as wide as the budget released to them; the river carries everything released so far to today,
// where it opens into Spent, Ordered and Left. One scale throughout. On a phone it runs downwards, beside the years.
//
// yearsLayout.js works out where everything runs, yearsColour.js gives each year its colour, yearsRiver.js draws it alive
// (WebGL2) and yearsStill.js as a finished still picture for browsers without it. The words are ordinary text and buttons on
// top; pointing at a year puts its figures into the headline and the totals, so nothing ever covers the picture.
import { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, LibraryBig, X } from "lucide-react";
import { SP, R, DATA, BRAND, TYPE, FONT } from "../theme.js";
import { fmtM } from "../ds.jsx";
import { brandSerif } from "../brandSerif.js";
import { pct, totals } from "./data.js";
import { layout } from "./yearsLayout.js";
import { mountRiver, FORM, formed } from "./yearsRiver.js";
import { mountStill } from "./yearsStill.js";
import { palette, hex } from "./yearsColour.js";

const M = (v) => (v ? fmtM(v) : "0"), many = (n) => `${n.toLocaleString("en")} ${n === 1 ? "project" : "projects"}`;
const calm = () => !!window.__PMO_SIM__ || matchMedia("(prefers-reduced-motion: reduce)").matches;
const thisYear = () => { const d = new Date(); return d.getFullYear() - (d.getMonth() < 6 ? 1 : 0); };
const byKey = (e) => e.target.matches(":focus-visible");
const lines = (r) => [["Released", r.released], ["Spent", r.spent], ["Ordered", r.ordered], [r.left < -0.5 ? "Over by" : "Left", Math.abs(r.left), r.left < -0.5]];
const say = (r) => lines(r).map(([a, v]) => `${a} ${M(v)}`).join(", ");
// The headline names what was asked for: one filter in plain words, several only counted (the line below lists them).
function headline(n, inYear, asked) {
  const N = n ? n.toLocaleString("en") : "No", p = n > 1 ? "projects" : "project", { key, label } = asked.length === 1 ? asked[0] : {};
  if (key === "over") return `${N} ${p} above the released budget${inYear}`; if (key === "org") return `${N} ${label} ${p}${inYear}`; if (key === "site" && label !== "Site not known") return `${N} ${p} at ${label}${inYear}`;
  return `${N} ${p}${inYear} ${n > 1 ? "match" : "matches"}${key === "q" ? ` ${label}` : ""}`;
}
const CSS = `@keyframes yearsIn{from{opacity:0;transform:translateY(9px)}}@keyframes yearsCard{from{opacity:0}}
.years-pick,.years-link{transition:background .18s,box-shadow .18s,color .25s}.years-pick{background:none}[data-tour="all-hero"] .years-pick.years-pick[aria-pressed="true"]{background:var(--yt)!important;box-shadow:inset 0 0 0 1.5px var(--yc)!important}
.years-pick>i{position:absolute;left:50%;bottom:100%;width:1.5px;margin-left:-.75px;border-radius:1px;background:linear-gradient(var(--yc),transparent);opacity:.7}html[data-theme="hashiya"] .years-river>canvas{clip-path:inset(0 6.5px 0 0)}.years-pick:focus-visible,.years-link:focus-visible{outline:2px solid var(--yf);outline-offset:2px}.years-river:focus-visible{outline:2px solid var(--yf);outline-offset:-6px;border-radius:14px}
@media (hover:hover){.years-pick:not([aria-pressed="true"]):hover,.years-link:hover{background:var(--yh)}}`;

// A figure that runs to its new value; the first time it is there when the river reaches the right edge. It is written straight into the page, so sixty changes a second cost no React work.
function Count({ value, on, long, style }) {
  const el = useRef(null), at = useRef(0);
  useLayoutEffect(() => {
    if (!on || calm() || at.current === value) { at.current = on ? value : 0; el.current.textContent = M(at.current); return undefined; }
    const a = at.current, t0 = performance.now(), ms = long.current ? FORM * 1000 : 420; let raf = 0;
    const run = () => { const t = Math.min(1, (performance.now() - t0) / ms); at.current = t < 1 ? a + (value - a) * (long.current ? Math.min(1, formed(t * FORM) / 0.93) : 1 - Math.pow(1 - t, 3)) : value; el.current.textContent = M(at.current); if (t < 1) raf = requestAnimationFrame(run); };
    run(); return () => cancelAnimationFrame(raf);
  }, [value, on, long]);
  return <span ref={el} style={style} />;
}

// One of the four totals, standing in the calm beside its part of the river.
function Figure({ T, label, value, note, warn, size, on, long, style }) {
  const color = warn ? T.textOf(DATA.danger) : T.text;
  return (
    <div data-years-total={label} style={{ position: "absolute", pointerEvents: "none", whiteSpace: "nowrap", ...style }}>
      <div style={{ fontFamily: FONT.body, fontSize: size > 40 ? 14 : 13, fontWeight: 600, color: warn ? color : T.textSoft, lineHeight: "17px" }}>{label}{note != null && <span style={{ marginLeft: 7, fontWeight: 500 }}>{note}</span>}</div>
      <Count value={value} on={on} long={long} style={{ ...TYPE.metricXL, display: "block", fontSize: size, lineHeight: 1.12, color }} />
    </div>);
}

/** years: byYear(all rows), oldest first · active: the chosen year, "none" (not known) or null · match: Set of IDs the other
 *  filters leave, or null · asked: those filters as [{ key, label }] · onPick(year | "none" | null) · onOpen(sap id) */
export function YearsHero({ T, years, all, active, match, asked = [], sync, onPick, onOpen }) {
  const box = useRef(null), host = useRef(null), river = useRef(null), card = useRef(null), first = useRef(true), over = useRef(null), touch = useRef(false), again = useRef(0);
  const [W, setW] = useState(0), [on, setOn] = useState(calm), [still, setStill] = useState(false), [hover, setHover] = useState(null), [keyed, setKeyed] = useState(-1), [want, setWant] = useState();
  // without a width a project covers the page: the river stays as it is
  useLayoutEffect(() => { const read = () => { const w = Math.round(box.current.clientWidth); if (w) setW(w); }; read(); const o = new ResizeObserver(read); o.observe(box.current); return () => o.disconnect(); }, []);

  const phone = W > 0 && W < 700, big = W > 1400, need = big ? 88 : 72, figure = big ? 150 : 122, light = T.mode === "light", now = thisYear();
  // the picture answers a press at once, the long list below follows when it is ready
  const pick = (v) => { setWant(v); startTransition(() => onPick(v)); }, year = want === undefined ? active : want; useEffect(() => setWant(undefined), [active]);
  const key = (y) => y.year ?? "none", at = year == null ? -1 : years.findIndex((y) => String(key(y)) === String(year)), hv = hover?.year ?? -1, focus = hv >= 0 ? hv : at;
  const L = useMemo(() => (W ? layout(years, { W, phone, need, figure, now: years.findIndex((y) => y.year === now) }) : null), [years, W, phone, need, figure, now]);
  const colours = useMemo(() => palette(years.map((y) => ({ now: y.year === now, size: y.released })), [DATA.violet, BRAND.blueBright, [BRAND.blueBright, DATA.cyan, 0.5], [DATA.cyan, DATA.positive, light ? 0.3 : 0.45]], BRAND.gold, light), [years, light, now]);
  const scene = useMemo(() => (L ? { L, colors: colours, light, ground: hex(T.surface), rest: hex(T.textSoft), end: phone ? 30 : 0 } : null), [L, colours, light, phone]); // eslint-disable-line react-hooks/exhaustive-deps
  const found = useMemo(() => (match ? years.map((y) => totals(y.rows.filter((r) => match.has(r.id)))) : null), [years, match]), whole = useMemo(() => (match ? totals(years.flatMap((y) => y.rows).filter((r) => match.has(r.id))) : all), [years, match, all]);

  // The drawing: made once, never again on a new render. A device may take the graphics away (a phone in the background, a laptop
  // that wakes up): the still picture stands in, and the living one is tried again and replaces it when it is ready.
  const ready = !!scene;
  useEffect(() => {
    if (!ready) return; const old = river.current, start = () => { old?.destroy(); setOn(true); };
    if (still) { river.current = mountStill(host.current); start(); return; }
    const living = mountRiver(host.current, { whole: !first.current, onStart: start, onFail: () => { old?.destroy(); again.current++; setStill(true); } }); if (living) river.current = living; else { again.current = 9; setStill(true); }
  }, [ready, still]);
  useEffect(() => {
    if (!still || again.current > 3) return undefined; const back = () => { if (!document.hidden) setStill(false); }, t = setTimeout(back, 1500);
    document.addEventListener("visibilitychange", back); return () => { clearTimeout(t); document.removeEventListener("visibilitychange", back); };
  }, [still]);
  useEffect(() => () => { river.current?.destroy(); river.current = null; }, []);
  useEffect(() => { if (scene) river.current?.set(scene); }, [scene, still]);
  useEffect(() => { const t = setTimeout(() => (on ? (first.current = false) : setOn(true)), on ? FORM * 1000 + 300 : 1800); return () => clearTimeout(t); }, [on]);

  // what is asked for keeps its light and is lifted out of the river, the rest goes quiet
  const lift = useMemo(() => years.map((_, i) => (focus < 0 || i === focus ? 0 : (i < focus ? -1 : 1) * (hv >= 0 && hv !== at ? 4 : 7))), [years, focus, hv, at]);
  useEffect(() => {
    river.current?.state({ lift, match, id: hover?.row?.id || null, on: years.map((_, i) => +(i === focus)), lit: years.map((_, i) => (focus < 0 ? 1 : i === focus ? 1.1 : i === at ? 0.5 : at >= 0 ? 0.12 : 0.3)) });
  }, [years, at, focus, lift, match, hover, still, ready]);

  // the pointer: a stream before it joins means its year, a strand in the river means its project
  const place = useCallback((x, y) => {
    const c = card.current; if (!c || !L) return; const w = c.offsetWidth, h = c.offsetHeight, inside = (v, size, all) => Math.min(Math.max(8, v), all - size - 8);
    // the words it should not lie on: the totals, the years and, on a computer, the headline
    const keep = phone ? [[L.W * 0.5, 0, L.W, 54], [0, 0, L.text + 12, L.H]] : [[0, 0, L.W * 0.53, 135], [L.mouth.x - 200, 0, L.W, big ? 112 : 98], [L.mouth.x + 70, L.arms.ordered.at - 66, L.W, L.H], [0, L.yL, L.mouth.x, L.H]];
    const spots = [[18, -h - 14], [-w - 18, -h - 14], [18, 20], [-w - 18, 20]].map(([dx, dy], i) => { const px = inside(x + dx, w, L.W), py = inside(y + dy, h, L.H); return { px, py, bad: keep.reduce((t, [a, b, d, e]) => t + Math.max(0, Math.min(px + w, d) - Math.max(px, a)) * Math.max(0, Math.min(py + h, e) - Math.max(py, b)), i) }; });
    const { px, py } = spots.reduce((m, q) => (q.bad < m.bad ? q : m)); c.style.transform = `translate(${Math.round(px)}px,${Math.round(py)}px)`;
  }, [L, phone, big]);
  const find = (x, y) => { const h = L.hit(x, y, lift, match); return !h ? null : h.band !== at && (h.stream || at >= 0) ? { year: h.band } : h.row ? { row: h.row, x, y } : null; };
  const where = (e) => { const r = host.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const move = (e) => {
    if (e.pointerType === "touch" || !L) return; const go = !over.current; over.current = where(e); if (!go) return;
    requestAnimationFrame(() => { if (!over.current) return; const [x, y] = over.current; over.current = null; const h = find(x, y); river.current?.state({ ptr: [x, y] }); setHover((o) => (o?.year === h?.year && o?.row === h?.row ? o : h)); if (h?.row) place(x, y); });
  };
  const leave = () => { over.current = null; setHover(null); setKeyed(-1); river.current?.state({ ptr: null }); };
  const press = (e) => {
    if (!L) return; const h = find(...where(e));
    if (h?.year != null) { setHover(null); pick(key(years[h.year])); } else if (h && (!touch.current || hover?.row === h.row)) onOpen(h.row.id); else setHover(h ? { ...h, touch: true } : null);
  };
  useLayoutEffect(() => { if (hover?.row) place(hover.x, hover.y); }, [hover, place]);

  // by keyboard: the arrows walk through the projects that are lit, largest first
  const reach = useMemo(() => (at >= 0 ? years[at].rows : years.flatMap((y) => y.rows).sort((a, b) => b.released - a.released)).filter((r) => r.released > 0 && (!match || match.has(r.id))), [years, at, match]);
  const go = (i) => {
    const n = (i + reach.length) % (reach.length || 1), row = reach[n], s = row && L?.strips.find((q) => q.part < 0 && q.threads.some((t) => t.row === row)); if (!s) return;
    const t = s.threads.find((q) => q.row === row), p = s.pts[Math.round((s.pts.length - 1) * 0.6)], o = (t.v0 + t.v1 - 1) * p.h; setKeyed(n); setHover({ row, x: p.x + p.nx * o, y: p.y + p.ny * o });
  };
  const keys = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); go(keyed < 0 ? 0 : keyed + d); } else if (e.key === "Enter" && hover?.row) onOpen(hover.row.id); else if (e.key === "Escape") leave(); };

  // the words: a year that is pointed at is read out before it is chosen
  const Y = focus >= 0 ? years[focus] : null, view = Y ? (found || years)[focus] : whole, since = years.find((y) => y.year), n = view.count, most = !match && Y?.biggest?.released > 0 ? Y.biggest : null;
  const inYear = Y ? (Y.year == null ? ", year not known" : ` in ${Y.label}`) : "", title = match ? headline(n, inYear, asked) : `${many(n)}${inYear || (since ? (years.length > 1 ? ` since ${since.label}` : ` in ${since.label}`) : "")}`;
  const hint = match ? `${asked.length > 1 ? `${asked.map((a) => a.label).join(" · ")}, out of` : "Out of"} ${(Y || all).count.toLocaleString("en")}${Y ? "" : ` projects since ${since?.label || "the first year"}`}` : "Each stream is one year's projects, as wide as their released budget.";
  const text = T.text, soft = T.textSoft, goldText = T.goldText || T.textOf(BRAND.gold), minus = view.left < -0.5, share = (v) => pct(v, view.released), own = { T, on, long: first }, words = big ? 58 : 50;
  const figs = [{ id: "spent", label: "Spent", value: view.spent, note: share(view.spent) }, { id: "ordered", label: "Ordered", value: view.ordered, note: share(view.ordered) }, { id: "left", label: minus ? "Over by" : "Left", value: Math.abs(view.left), note: minus ? null : share(view.left), warn: minus }];
  // the first time, a year's words appear as the water passes its place
  const seen = (S) => { if (!on) return { opacity: 0 }; if (!first.current || calm()) return null; let t = 0; while (t < FORM && L.S0 - 30 + (L.S1 - L.S0 + 220) * formed(t) < S) t += 0.02; return { animation: `yearsIn .55s cubic-bezier(.2,.8,.3,1) ${t.toFixed(2)}s both` }; };

  return (
    <section ref={box} data-page-hero="" data-tour="all-hero" aria-label="All years" onPointerLeave={leave}
      style={{ position: "relative", flex: "none", overflow: "hidden", isolation: "isolate", borderRadius: R.xl, border: `1px solid ${T.heroBorder || T.border}`, boxShadow: T.shadow, background: T.hero, color: text, fontFamily: FONT.body, height: phone || !L ? undefined : L.H, minHeight: L ? undefined : 545, "--yf": T.textOf(BRAND.gold), "--yh": T.rowHover }}>
      <style>{CSS}</style>
      <div style={{ position: phone ? "relative" : "absolute", left: phone ? 0 : 28, top: phone ? 0 : 24, width: phone ? "auto" : L ? Math.min(W * 0.53, L.mouth.x - (big ? 308 : 260)) : "53%", padding: phone ? `${SP.lg}px ${SP.lg}px 0` : 0, zIndex: 2, pointerEvents: "none" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, ...TYPE.label, color: goldText }}><LibraryBig size={13} strokeWidth={2.2} aria-hidden="true" />{sync ? `SAP figures of ${sync.report_date}` : "SAP, every fiscal year"}</div>
        <h2 style={{ margin: "7px 0 0", fontFamily: brandSerif(), fontWeight: 600, lineHeight: 1.12, letterSpacing: "-0.012em", color: text, overflowWrap: "anywhere", textWrap: "balance", display: "-webkit-box", WebkitLineClamp: phone && match ? 1 : 2, WebkitBoxOrient: "vertical", overflow: "hidden", paddingBottom: 6, marginBottom: -6 }}><span style={{ fontSize: phone ? Math.min(24, Math.max(19, (W - 32) / (title.length * 0.5))) : big ? 44 : W < 940 ? 29 : 37 }}>{title.split(/(FY \S+|“.*”)/).map((t, i) => (i % 2 ? <span key={i} style={{ whiteSpace: t.length < 24 ? "nowrap" : undefined }}>{t}</span> : t))}</span></h2>
        {at >= 0 || most ? <div style={{ display: "flex", gap: 6, marginTop: phone ? 6 : 9, height: phone ? 40 : 32, minWidth: !phone && W < 940 ? 340 : undefined, pointerEvents: "auto" }}>
          {most && <button type="button" className="years-link" tabIndex={hv >= 0 && hv !== at ? -1 : 0} onClick={() => onOpen(most.id)} style={{ ...chip(T), minWidth: 0 }}><span style={{ color: soft }}>Largest</span><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{most.name}</span><b>{M(most.released)}</b></button>}
          {at >= 0 && <button type="button" className="years-link" onClick={() => pick(null)} aria-label="Show all years" style={{ ...chip(T), flex: "none" }}><X size={14} aria-hidden="true" />{W < 940 ? "All years" : "Show all years"}</button>}
        </div> : <p style={{ margin: phone ? "6px 0 0" : "8px 0 0", height: phone ? 40 : undefined, fontSize: phone ? 13 : big ? 16 : 14.5, lineHeight: 1.45, color: soft, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{hint}</p>}
      </div>
      <div data-years-picture="" style={{ position: phone ? "relative" : "absolute", inset: phone ? undefined : 0, height: L?.H }}>
        <div ref={host} className="years-river" role="group" tabIndex={0} aria-label="The projects in the river, largest first. Arrow keys move, Enter opens." onPointerDown={(e) => { touch.current = e.pointerType === "touch"; }} onPointerMove={move} onClick={press} onKeyDown={keys} onFocus={(e) => { if (byKey(e)) go(0); }} onBlur={leave} style={{ position: "absolute", inset: 0, cursor: hover ? "pointer" : "default" }} />
        {L && years.map((y, i) => { const l = L.labels[i], cur = y.year === now, sel = i === at, off = (focus >= 0 && i !== focus) || (found && !found[i].count), tint = cur && (Y ? i === focus : !match) ? goldText : undefined;
          return <button key={key(y)} type="button" className="years-pick" data-year={key(y)} aria-pressed={sel} aria-label={`${y.label}${cur ? ", this year" : ""}: ${many(y.count)}. ${say(y)}.${found ? ` ${found[i].count} of them match, ${say(found[i])}.` : ""}`}
            onClick={() => pick(sel ? null : key(y))} onPointerEnter={(e) => { if (e.pointerType !== "touch") setHover({ year: i }); }} onPointerLeave={() => setHover(null)} onFocus={(e) => { if (byKey(e)) setHover({ year: i }); }} onBlur={() => setHover(null)}
            style={{ position: "absolute", left: phone ? l.x - 8 : l.x - l.room / 2, top: phone ? l.y - 18 : l.y, width: phone ? L.text + 16 : l.room, height: phone ? (cur ? 51 : 37) : undefined, padding: phone ? "0 8px 1px" : "5px 0 6px", border: 0, borderRadius: R.md, cursor: "pointer", textAlign: phone ? "left" : "center", whiteSpace: "nowrap", fontFamily: FONT.body, fontWeight: 600, color: off ? soft : text, "--yc": colours.css[i], "--yt": `${colours.css[i]}2E`, ...seen(L.sourceS[i]) }}>
            {l.drop > 0 && <i aria-hidden="true" style={{ height: l.drop - 8 }} />}
            <span style={{ display: phone ? "flex" : "block", gap: 8, fontSize: phone ? 14.5 : big ? 15.5 : 13.5, lineHeight: phone ? "18px" : big ? "20px" : "18px" }}><b style={{ display: "block", fontWeight: 700, fontSize: phone ? undefined : big ? 18 : 15, lineHeight: phone ? undefined : big ? "23px" : "20px", color: tint }}>{phone && y.year == null ? "No year" : y.short}</b>{M((found ? found[i] : y).released)}</span>
            <span style={{ display: "block", fontSize: big ? 13.5 : 12, lineHeight: big ? "18px" : phone ? "14px" : "16px", fontWeight: found?.[i].count ? 700 : 400, color: found?.[i].count || i === focus ? text : soft }}>{found ? `${found[i].count} of ${y.count}` : many(y.count)}</span>
            {cur && <b style={{ display: "block", fontSize: big ? 13.5 : 12, lineHeight: phone ? "14px" : "16px", fontWeight: 700, color: tint }}>This year</b>}
          </button>; })}
        {L && L.gaps.map((g) => <div key={g.x + "-" + g.y} style={{ position: "absolute", left: phone ? g.x : g.x - Math.min(120, g.w) / 2, top: phone ? g.y - 9 : L.yL + 8, width: phone ? undefined : Math.min(120, g.w), whiteSpace: phone ? "nowrap" : undefined, textAlign: phone ? "left" : "center", fontSize: 12, lineHeight: "16px", color: soft, pointerEvents: "none", ...seen(L.S0 + 60) }}>{g.n === 1 ? "1 year" : `${g.n} years`} without projects</div>)}
        {L && <Figure {...own} label="Released" value={view.released} size={phone ? 28 : big ? 52 : 44} style={{ right: phone ? SP.lg : W - L.mouth.x - 6, top: phone ? 2 : big ? 30 : 24, textAlign: "right" }} />}
        {L && !phone && figs.map((f, j) => <Figure key={f.id} {...own} {...f} size={big ? 34 : 28} style={{ left: L.aE + 2, top: j ? L.arms[f.id].at - words - 7 : big ? 48 : 38 }} />)}
        {hover?.row && <Card T={T} cardRef={card} r={hover.row} years={years} colours={colours} open={hover.touch ? () => onOpen(hover.row.id) : null} />}
      </div>
      {L && phone && <div style={{ position: "relative", height: 52, marginBottom: SP.md }}>{figs.map((f, j) => <Figure key={f.id} {...own} {...f} size={21} style={[{ right: SP.lg, textAlign: "right" }, { left: "44%", transform: "translateX(-50%)", textAlign: "center" }, { left: SP.lg }][j]} />)}</div>}
      <div aria-live="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" }}>{keyed >= 0 && hover?.row ? `${hover.row.name}. ${say(hover.row)}.` : hv < 0 ? `${title}. ${say(view)}.` : ""}</div>
    </section>);
}

const chip = (T) => ({ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 32, padding: "0 11px", border: `1px solid ${T.borderStrong || T.border}`, borderRadius: R.pill, background: T.surfaceRaised, color: T.text, cursor: "pointer", fontFamily: FONT.body, fontSize: 13, fontWeight: 600 });

// The project under the pointer.
function Card({ T, cardRef, r, years, colours, open }) {
  const i = years.findIndex((y) => y.rows.includes(r));
  return (
    <div ref={cardRef} style={{ position: "absolute", left: 0, top: 0, width: 284, zIndex: 3, pointerEvents: open ? "auto" : "none", padding: "12px 14px 13px", borderRadius: R.md, background: T.surfaceFloat || T.surface, border: `1px solid ${T.borderStrong || T.border}`, boxShadow: T.shadowLg || T.shadow, animation: "yearsCard .12s both" }}>
      <div style={{ display: "flex", gap: 9 }}><span style={{ flex: "none", width: 4, borderRadius: 2, background: colours.css[i] }} /><div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.3, overflowWrap: "anywhere", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{r.name}</div>
        <div style={{ fontSize: 12, color: T.textSoft, marginTop: 2 }}>{r.id} · {years[i].label}</div></div></div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 16px", marginTop: 11 }}>{lines(r).map(([label, v, bad]) => <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 12.5, color: bad ? T.textOf(DATA.danger) : T.textSoft }}>{label}<b style={{ ...TYPE.metricSm, fontSize: 15, color: bad ? T.textOf(DATA.danger) : T.text }}>{M(v)}</b></div>)}</div>
      {open && <button type="button" onClick={(e) => { e.stopPropagation(); open(); }} style={{ ...chip(T), marginTop: 11, minHeight: 44, width: "100%", justifyContent: "center" }}>Open project<ArrowUpRight size={15} aria-hidden="true" /></button>}
    </div>);
}
