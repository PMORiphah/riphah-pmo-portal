// SAP's own summary tables, as its PS Dashboard showed them at the last sync. Nothing is worked out again: only the bars, the plain
// headings and, where SAP prints no total, the sum of its own column are added.
import { memo, useMemo, useRef, useState } from "react";
import { Table2 } from "lucide-react";
import { FONT, R, SP } from "../theme.js";
import { HeroSwitch, SectionHead, dsTableVars, dsTh } from "../ds.jsx";
import { VIEWS, grid, readTable } from "./view.js";
import { HUE, M, NUM, chosen } from "./look.js";
import { useLive } from "./List.jsx";

const f = (T, size, weight, color) => ({ font: `${weight} ${size}px/1.4 ${FONT.body}`, color });
const head = (T, right) => ({ ...dsTh(T, { align: right ? "right" : "left" }), position: "static", fontSize: 12, fontWeight: 650, letterSpacing: 0, textTransform: "none", color: T.textSoft, padding: "10px 14px" });
const line = (T) => `1px solid ${T.border}`;
const hue = (T, c) => HUE[c.of] || T.blueBright, two = (v) => Math.round(v * 255).toString(16).padStart(2, "0");
const share = (n, max) => `${Math.max(0, Math.min(1, max > 0 ? n / max : 0)) * 100}%`;

/** A figure over a clear line, as long as the figure is large in its column. */
const Figure = ({ T, c, cell, max }) => (
  <span style={{ position: "relative", display: "block", padding: "10px 14px 11px" }}>
    {c.kind === "amount" && cell.n > 0 && <span aria-hidden="true" className="all-grow" style={{ position: "absolute", left: 6, right: 6, bottom: 4, height: 3 }}><span style={{ display: "block", height: "100%", width: share(cell.n, max), minWidth: 4, borderRadius: 3, background: hue(T, c) }} /></span>}
    <span style={NUM}>{cell.text}</span>
  </span>
);

function Plain({ T, t }) {
  return (
    <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
      <thead><tr>{t.cols.map((c) => <th key={c.i} scope="col" title={`In SAP: ${c.ps}`} style={head(T, c.kind !== "name")}>{c.label}</th>)}</tr></thead>
      <tbody>{t.lines.map((l, i) => <tr key={i} data-all-live="" style={{ "--d": `${Math.min(i, 12) * 40}ms` }}>{t.cols.map((c) => <td key={c.i} style={{ ...f(T, 13, c.kind === "name" ? 600 : 400, T.text), padding: c.kind === "name" ? "9px 14px" : 0, textAlign: c.kind === "name" ? "left" : "right", borderBottom: line(T) }}>{c.kind === "name" ? l[c.i].text : <Figure T={T} c={c} cell={l[c.i]} max={t.max[c.i]} />}</td>)}</tr>)}</tbody>
      <tfoot><tr>{t.cols.map((c) => <td key={c.i} style={{ ...f(T, 13, 700, T.text), ...NUM, padding: "12px 14px", textAlign: c.kind === "name" ? "left" : "right", background: T.surfaceRaised }}>{t.total[c.i].text}</td>)}</tr></tfoot>
    </table>
  );
}

const say = (m, cell) => (!cell ? "" : cell.n == null || m.kind !== "amount" ? cell.text : M(cell.n)), figure = (m, n) => (n == null ? "" : m.kind === "amount" ? M(n) : n.toLocaleString("en"));
/** Two names against one figure: years across, the larger the figure the stronger the light in its cell. */
function Cross({ T, g, m }) {
  const max = g.max(m), top = T.mode === "dark" ? .5 : .42, sums = m.kind !== "share" && g.all(m) != null;
  return (
    <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
      <thead><tr><th scope="col" style={head(T)}>{g.a.label}</th>{g.across.map((y) => <th key={y} scope="col" style={{ ...head(T, true), padding: "10px 8px" }}>{y}</th>)}{sums && <th scope="col" style={head(T, true)}>Total</th>}</tr></thead>
      <tbody>{g.down.map((x, i) => <tr key={x} data-all-live="" style={{ "--d": `${i * 45}ms` }}>
        <th scope="row" style={{ ...f(T, 13, 600, T.text), textAlign: "left", padding: "10px 14px", borderBottom: line(T) }}>{x}</th>
        {g.across.map((y) => { const c = g.cell(x, y, m); return <td key={y} title={c ? `${x}, ${y}: ${m.label} ${c.text}` : undefined} style={{ ...f(T, 13, 500, c?.n ? T.text : T.muted), ...NUM, position: "relative", padding: "10px 8px", textAlign: "right", borderBottom: line(T) }}>
          {c?.n > 0 && max > 0 && <span aria-hidden="true" className="all-glow" style={{ position: "absolute", inset: "3px 2px", borderRadius: 7, background: `${hue(T, m)}${two(.07 + top * Math.sqrt(c.n / max))}` }} />}
          <span style={{ position: "relative" }}>{say(m, c)}</span></td>; })}
        {sums && <td style={{ ...f(T, 13, 700, T.text), ...NUM, padding: "10px 14px", textAlign: "right", borderBottom: line(T) }}>{figure(m, g.rowSum(x, m))}</td>}
      </tr>)}</tbody>
      {sums && <tfoot><tr><td style={{ ...f(T, 13, 700, T.text), padding: "12px 14px", background: T.surfaceRaised }}>Total</td>{g.across.map((y) => <td key={y} style={{ ...f(T, 13, 700, T.text), ...NUM, padding: "12px 8px", textAlign: "right", background: T.surfaceRaised }}>{figure(m, g.colSum(y, m))}</td>)}<td style={{ ...f(T, 13, 700, T.text), ...NUM, padding: "12px 14px", textAlign: "right", background: T.surfaceRaised }}>{figure(m, g.all(m))}</td></tr></tfoot>}
    </table>
  );
}

/** On a phone every line is a small block: its name, then each figure with its bar, all measured against its own budget. */
function Block({ T, t, cells, last, i }) {
  const names = t.cols.filter((c) => c.kind === "name"), count = t.cols.find((c) => c.kind === "count"), rest = t.cols.filter((c) => c.kind !== "name" && c !== count);
  const full = cells[t.cols.find((c) => c.of === "budget")?.i]?.n || Math.max(0, ...rest.map((c) => (c.kind === "amount" ? cells[c.i].n || 0 : 0)));
  return (
    <div data-all-live="" style={{ "--d": `${Math.min(i, 5) * 40}ms`, padding: "13px 15px", borderTop: i ? line(T) : 0, background: last ? T.surfaceRaised : "transparent" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}><b style={f(T, 14.5, 650, T.text)}>{names.map((c) => cells[c.i].text).filter(Boolean).join(" · ")}</b>{count && <span style={{ ...f(T, 13, 500, T.muted), ...NUM }}>{cells[count.i].text} projects</span>}</div>
      {rest.filter((c) => cells[c.i].text).map((c) => <div key={c.i} style={{ display: "grid", gridTemplateColumns: "92px 1fr 76px", alignItems: "center", gap: 10, marginTop: 7 }}>
        <span style={f(T, 13, 400, T.muted)}>{c.label}</span>
        <span aria-hidden="true" style={{ height: 7, borderRadius: 7, background: c.kind === "amount" && !last ? T.border : "transparent", overflow: "hidden" }}>{c.kind === "amount" && !last && <span className="all-grow" style={{ display: "block", height: "100%", width: share(cells[c.i].n || 0, full), borderRadius: 7, background: hue(T, c) }} />}</span>
        <span style={{ ...f(T, 13.5, 600, T.text), ...NUM, textAlign: "right" }}>{c.kind === "amount" && cells[c.i].n != null ? M(cells[c.i].n) : cells[c.i].text}</span>
      </div>)}
    </div>
  );
}
/** … and a cross-table shows one name at a time, its years as bars. */
function PhoneCross({ T, g, m }) {
  const [x, setX] = useState(g.down[0]), at = g.down.includes(x) ? x : g.down[0], own = g.across.map((y) => [y, g.cell(at, y, m)]), max = Math.max(1, ...own.map(([, c]) => c?.n || 0)), sum = g.rowSum(at, m);
  return (
    <div style={{ padding: "13px 15px" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>{g.down.map((d) => <button key={d} type="button" aria-pressed={d === at} onClick={() => setX(d)} className="pmo-focusable all-pick" style={{ ...f(T, 13, d === at ? 650 : 500), minHeight: 40, padding: "0 13px", borderRadius: R.pill, cursor: "pointer", ...chosen(T, d === at) }}>{d}</button>)}</div>
      {own.map(([y, c], i) => <div key={y} data-all-live="" style={{ "--d": `${i * 35}ms`, display: "grid", gridTemplateColumns: "66px 1fr 74px", alignItems: "center", gap: 10, minHeight: 32 }}>
        <span style={{ ...f(T, 13, 500, T.textSoft), ...NUM }}>{y}</span>
        <span aria-hidden="true" style={{ height: 9, borderRadius: 9, background: T.border, overflow: "hidden" }}><span className="all-grow" style={{ display: "block", height: "100%", width: share(c?.n || 0, max), borderRadius: 9, background: hue(T, m) }} /></span>
        <span style={{ ...f(T, 13.5, 600, c ? T.text : T.muted), ...NUM, textAlign: "right" }}>{c ? say(m, c) : "None"}</span></div>)}
      {sum != null && <div style={{ ...f(T, 14, 700, T.text), ...NUM, display: "flex", justifyContent: "space-between", marginTop: 8, paddingTop: 10, borderTop: line(T) }}><span>Total</span><span>{figure(m, sum)}</span></div>}
    </div>
  );
}

/** The four reports as large buttons, two by two, where a finger chooses. */
const Reports = ({ T, value, items, onChange }) => (
  <div role="group" data-all-ps-view="" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, width: "100%" }}>{items.map(([v, l]) => { const on = v === value; return <button key={v} type="button" aria-pressed={on} onClick={() => onChange(v)} className="pmo-focusable all-pick"
    style={{ ...f(T, 14, on ? 650 : 500), minHeight: 44, borderRadius: R.md, cursor: "pointer", ...chosen(T, on, T.surface) }}>{l}</button>; })}</div>
);

/** left: what is left of every project in the list above, to explain SAP's other total. */
export const PsTables = memo(function PsTables({ T, phone, breakdowns, sapDate, left: ours }) {
  const box = useRef(null), views = Object.keys(VIEWS).filter((v) => breakdowns.some((b) => b.view === v && b.rows?.length)), [pick, setPick] = useState(null), view = views.includes(pick) ? pick : views[0];
  const tables = useMemo(() => breakdowns.filter((b) => b.view === view && b.rows?.length).map((b) => { const t = readTable(b); return { n: b.n, t, g: view === "pivots" ? grid(t) : null }; }), [breakdowns, view]);
  const measures = [...new Map(tables.flatMap((x) => x.g?.measures || []).map((m) => [m.label, m])).values()], [want, setWant] = useState("Released"), measure = measures.some((m) => m.label === want) ? want : measures[0]?.label;
  useLive(box);
  const left = tables.map(({ t }) => { const c = t.cols.find((k) => k.of === "left"); return c ? t.total[c.i].n : null; }).find((n) => n != null);
  return (
    <section ref={box} data-tour="all-ps" style={{ minWidth: 0 }}>
      <SectionHead T={T} icon={Table2} title="SAP's own summary"
        right={views.length > 1 && !phone && <HeroSwitch T={T} onDark={false} value={view} onChange={setPick} data-all-ps-view="" items={views.map((v) => [v, VIEWS[v]])} />} />
      {views.length > 1 && phone && <div style={{ marginBottom: SP.md }}><Reports T={T} value={view} onChange={setPick} items={views.map((v) => [v, VIEWS[v]])} /></div>}
      <p style={{ ...f(T, 13.5, 400, T.textSoft), margin: `0 0 ${SP.md}px` }}>{views.length ? `The tables of SAP's own report, read ${sapDate ? `on ${sapDate}` : "at the last sync"}. They cover every project, whatever is chosen above.` : "SAP's own tables arrive with the next sync."}</p>
      {views.length > 0 && <>
        {measures.length > 1 && <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, marginBottom: SP.md }}><span style={f(T, 13, 500, T.textSoft)}>Show</span><HeroSwitch T={T} onDark={false} size="sm" value={measure} onChange={setWant} data-all-ps-measure="" items={measures.map((m) => [m.label, m.label])} /></div>}
        <div style={{ display: "flex", flexDirection: "column", gap: SP.lg }}>{tables.map(({ n, t, g }) => { const m = g?.measures.find((k) => k.label === measure); return (
          <div key={n} className="pmo-scroll" data-all-ps-table={`${view}:${n}`} style={{ ...dsTableVars(T), overflowX: "auto", background: T.surface, border: line(T), borderRadius: R.lg, boxShadow: T.shadowSm }}>
            {phone ? (m ? <PhoneCross T={T} g={g} m={m} /> : [...t.lines, t.total].map((l, i) => <Block key={i} T={T} t={t} cells={l} i={i} last={i === t.lines.length} />)) : m ? <Cross T={T} g={g} m={m} /> : <Plain T={T} t={t} />}
          </div>); })}</div>
        {left != null && Math.abs(left - ours) > 1 && <p style={{ ...f(T, 13, 400, T.textSoft), margin: `${SP.md}px 0 0` }}>SAP counts a project above its release as 0 left, so its total left is {M(left)}. At the top of this page what is above is taken off: {M(ours)}.</p>}
      </>}
    </section>
  );
});
