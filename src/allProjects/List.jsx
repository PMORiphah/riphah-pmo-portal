// The list of All Projects: a summary with every release as a glass tube, all of SAP's columns in full rupees, or cards on a phone.
import { memo, useEffect, useRef } from "react";
import { ArrowDown, ArrowRight, ArrowUp, ChevronRight } from "lucide-react";
import { BRAND, FONT, R, SP, TYPE } from "../theme.js";
import { Badge, Button } from "../ui.jsx";
import { DataTable, dsTh, goldText, hueText } from "../ds.jsx";
import { PORTAL_YEAR, full, nothing, pct, usage, yearLabel } from "./data.js";
import { otherName, split } from "./view.js";
import { HUE, M, NUM, TONE, heightVar, hovered } from "./look.js";

export const STEP_ROWS = 60;
const pc = (v) => `${(v * 100).toFixed(2)}%`;
const TAGS = { current: [`${PORTAL_YEAR} project`, BRAND.blueBright], open: ["Open past project", BRAND.gold], closed: ["Closed past project", TONE.none] };

/** Whatever carries data-all-live lights up while it is in view: tubes and bars fill, and a light passes down the list. While a project
 *  covers the page nothing changes, so that coming back finds the list as it was. */
export function useLive(ref) {
  useEffect(() => {
    const io = new IntersectionObserver((seen) => seen.forEach((e) => (e.isIntersecting || e.boundingClientRect.height > 0) && e.target.toggleAttribute("data-in", e.isIntersecting)), { rootMargin: "30px 0px" });
    ref.current?.querySelectorAll("[data-all-live]").forEach((r) => io.observe(r));
    return () => io.disconnect();
  });
}
const live = (r, i) => ({ "data-all-row": r.id, "data-all-live": "", style: { "--d": `${i < 14 ? i * 32 : 0}ms`, "--k": `${((i % 16) * 0.16).toFixed(2)}s` } });

/** The searched words, marked where they stand. */
function Hi({ T, text, q }) {
  const words = q.trim().split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length || !text) return text || "";
  return String(text).split(new RegExp(`(${words.join("|")})`, "gi")).map((p, i) => (i % 2 ? <mark key={i} style={{ background: "none", color: goldText(T), boxShadow: `inset 0 -2px 0 ${T.gold}` }}>{p}</mark> : p));
}

/** What was released, as a glass tube: spent, ordered, left. Used past the release, the rest is striped after a mark. */
function Tube({ T, r, height = 12 }) {
  const s = split(r);
  return (
    <span role="img" aria-label={`Released PKR ${full(r.released)}: spent ${full(r.spent)}, ordered ${full(r.ordered)}, ${r.over ? `over by ${full(-r.left)}` : `left ${full(r.left)}`}`} style={{ position: "relative", display: "block" }}>
      <span className="all-tube" style={{ "--h": `${height}px` }}>
        <span className="all-fill">
          {s.spent > 0 && <i style={{ left: 0, width: pc(s.spent), minWidth: 3, backgroundColor: HUE.spent }} />}
          {s.ordered > 0 && <i style={{ left: pc(s.spent), width: pc(s.ordered), minWidth: 3, backgroundColor: HUE.ordered }} />}
          {s.left > 0.002 && <i style={{ left: pc(s.spent + s.ordered), right: 0, backgroundColor: HUE.left }} />}
          {s.past > 0 && <i className="all-past" style={{ right: 0, width: pc(s.past), minWidth: 4, backgroundColor: HUE.over }} />}
        </span>
      </span>
      {s.past > 0 && r.released > 0 && <i aria-hidden="true" className="all-mark" style={{ right: `max(${pc(s.past)}, 4px)` }} />}
    </span>
  );
}

const Tag = ({ T, place }) => { const t = TAGS[place]; return t ? <span data-all-place={place} style={{ font: `600 11px/1.5 ${FONT.body}`, color: place === "open" ? goldText(T) : hueText(T, t[1]), background: `${t[1]}1F`, borderRadius: R.pill, padding: "0 8px", whiteSpace: "nowrap" }}>{t[0]}</span> : null; };
const clamp = (n) => ({ display: "-webkit-box", WebkitLineClamp: n, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere" });

function Project({ T, r, q, size = 14, tag = true }) {
  const other = otherName(r);
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "2px 8px" }}>
        <span style={{ ...TYPE.mono, fontSize: 12, color: T.muted, whiteSpace: "nowrap" }}><Hi T={T} text={r.id} q={q} /></span>{tag && <Tag T={T} place={r.place} />}
      </div>
      <div title={r.name} style={{ font: `600 ${size}px/1.35 ${FONT.body}`, color: T.text, marginTop: 2, ...clamp(2) }}><Hi T={T} text={r.name} q={q} /></div>
      {other && <div title={other} style={{ font: `400 12px/1.45 ${FONT.body}`, color: T.muted, marginTop: 1, ...clamp(1) }}>In SAP: <Hi T={T} text={other} q={q} /></div>}
    </div>
  );
}
const Status = ({ T, r, style }) => <Badge T={T} color={TONE[r.tone]} dot style={style} title={usage(r)}>{r.status}</Badge>;
const Site = ({ T, r, q }) => (r.site || r.centreName ? <span title={r.centreName || undefined}><Hi T={T} text={r.site || r.centreName} q={q} /></span> : <span style={{ color: T.muted }}>Site not known</span>);
const Year = ({ T, r }) => <span style={{ whiteSpace: "nowrap", fontVariantNumeric: "lining-nums", color: r.year ? T.text : T.muted }}>{yearLabel(r.year)}</span>;

/** Spent, ordered, left: the figures under a tube, in the order of its colours. */
function Three({ T, r, named, size = 13 }) {
  const last = r.over ? ["Over by", -r.left, HUE.over] : ["Left", r.left, HUE.left];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.12fr", gap: 6, marginTop: named ? 8 : 6 }}>
      {[["Spent", r.spent, HUE.spent], ["Ordered", r.ordered, HUE.ordered], last].map(([l, v, c]) => (
        <span key={l} title={l === "Over by" ? `Spent and ordered are PKR ${full(v)} above what was released${r.inBudget ? ", still inside the budget in SAP" : ""}` : `${l} PKR ${full(v)}`} style={{ ...NUM, minWidth: 0, font: `600 ${size}px/1.4 ${FONT.body}`, color: l === "Over by" ? hueText(T, c) : v ? T.text : T.muted }}>
          {(named || l === "Over by") && <span style={{ display: named ? "block" : "inline", fontWeight: 400, fontSize: 12, color: l === "Over by" ? "inherit" : T.muted }}>{named && <i aria-hidden="true" style={{ display: "inline-block", width: 8, height: 8, borderRadius: 3, background: c, marginRight: 5 }} />}{l}{named ? "" : " "}</span>}
          {M(v)}
        </span>))}
    </div>
  );
}

function Sort({ by, sort, onSort, first = "desc", dot, right, children }) {
  const on = sort.by === by, up = on ? sort.dir === "asc" : first === "asc", Arrow = up ? ArrowUp : ArrowDown;
  return (
    <button type="button" className="all-sort pmo-focusable" data-all-sort={by} data-on={on ? "" : undefined} aria-pressed={on} onClick={() => onSort(by, on ? (sort.dir === "asc" ? "desc" : "asc") : first)}
      title={`Sort by ${String(children).toLowerCase()}`} style={right ? { flexDirection: "row-reverse" } : undefined}>
      {dot && <i aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 3, background: dot, flexShrink: 0 }} />}{children}<Arrow size={11} strokeWidth={2.8} aria-hidden="true" />
    </button>
  );
}
const head = (T, o) => ({ ...dsTh(T, o), fontSize: 12, fontWeight: 650, letterSpacing: 0, textTransform: "none", color: T.textSoft });
const sorted = (sort, by) => (sort.by === by ? (sort.dir === "asc" ? "ascending" : "descending") : undefined);
const EDGE = { paddingLeft: SP.lg };
const plain = (T) => ({ borderRadius: 0, ...(T.mode === "dark" ? null : { "--ds-row-hover": hovered(T) }) });

function Summary({ T, rows, q, sort, onSort, onOpen }) {
  const th = (o) => ({ ...head(T, o), top: "var(--all-top, 0px)" }), s = { sort, onSort };
  return (
    <DataTable T={T} phone={false} rows={rows} rowKey={(r) => r.id} rowProps={live} onRowClick={(r) => onOpen(r.id)} style={{ ...plain(T), overflow: "visible" }}
      header={<thead><tr>
        <th scope="col" aria-sort={sorted(sort, "name")} style={{ ...th({}), ...EDGE }}><Sort {...s} by="name" first="asc">Project</Sort></th>
        <th scope="col" aria-sort={sorted(sort, "year")} style={th({ width: "clamp(90px, 6.9vw, 100px)" })}><Sort {...s} by="year">Year</Sort></th>
        <th scope="col" aria-sort={sorted(sort, "site")} style={th({ width: "clamp(124px, 9.8vw, 146px)" })}><Sort {...s} by="site" first="asc">Site</Sort></th>
        <th scope="col" aria-sort={sorted(sort, "released")} style={th({ width: "clamp(94px, 7.2vw, 106px)", align: "right" })}><Sort {...s} by="released" right>Released</Sort></th>
        <th scope="col" aria-sort={sorted(sort, ["spent", "ordered", "left"].find((k) => k === sort.by))} style={{ ...th({ width: "clamp(268px, 21.2vw, 320px)" }), paddingLeft: SP.xl }}><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.12fr", gap: 6 }}>
          <span><Sort {...s} by="spent" dot={HUE.spent}>Spent</Sort></span><span><Sort {...s} by="ordered" dot={HUE.ordered}>Ordered</Sort></span><span><Sort {...s} by="left" dot={HUE.left}>Left</Sort></span></div></th>
        <th scope="col" aria-sort={sorted(sort, "status")} style={th({ width: "clamp(152px, 11.2vw, 162px)" })}><Sort {...s} by="status" first="asc">SAP status</Sort></th>
      </tr></thead>}
      columns={[
        { key: "p", td: EDGE, width: "auto", render: (r) => <Project T={T} r={r} q={q} /> },
        { key: "y", render: (r) => <Year T={T} r={r} /> },
        { key: "s", render: (r) => <><div style={{ fontSize: 13, color: T.text }}><Site T={T} r={r} q={q} /></div>{r.org && <div style={{ color: T.muted }}>{r.org}</div>}</> },
        { key: "r", align: "right", render: (r) => <span title={`PKR ${full(r.released)}`} style={{ ...NUM, font: `700 15.5px/1.3 ${FONT.body}`, color: r.released ? T.text : T.muted }}>{M(r.released)}</span> },
        { key: "b", td: { paddingLeft: SP.xl }, render: (r) => <><Tube T={T} r={r} />{r.released || r.spent || r.ordered ? <Three T={T} r={r} /> : <div style={{ fontSize: 13, color: T.muted, marginTop: 6 }}>{nothing("released", r)}</div>}</> },
        { key: "t", td: { position: "relative" }, render: (r) => <>{r.status ? <Status T={T} r={r} /> : <span style={{ color: T.muted }}>No status</span>}<ChevronRight className="all-go" size={16} color={T.muted} aria-hidden="true" /></> },
      ]} />
  );
}

/** Every column SAP has, in plain words, what matters most first; SAP's own word stands beneath where it is another one. */
const WIDE = [["year", "Year", "launch year", 102, "text"], ["status", "SAP status", "status", 154, "text"], ["budget", "Budget in SAP", "total budget", 124], ["released", "Released", "released", 124], ["ordered", "Ordered", "commitment", 118], ["spent", "Spent", "expenditure", 124],
  ["left", "Left", "available", 144], ["utilization", "Used", "utilization %", 92, "qty"], ["budgetYear", "Budget year", "budget year", 108, "text"], ["plannedQty", "Planned quantity", "planned qty", 128, "qty"], ["actualQty", "Actual quantity", "actual qty", 124, "qty"]];
const LATER = ["budgetYear", "plannedQty", "actualQty", "utilization"];

function Wide({ T, rows, all, totals, q, sort, onSort, onOpen }) {
  const top = useRef(null), box = useRef(null), s = { sort, onSort };
  useEffect(() => heightVar(top.current, "--all-h1", box.current), []);
  const sides = (el) => { box.current.toggleAttribute("data-slid", el.scrollLeft > 2); box.current.toggleAttribute("data-more", el.scrollWidth - el.clientWidth - el.scrollLeft > 8); };
  useEffect(() => { const el = box.current.querySelector("[data-all-wide]"), ro = new ResizeObserver(() => sides(el)); ro.observe(el); return () => ro.disconnect(); }, []);
  const on = () => { const el = box.current.querySelector("[data-all-wide]"); const rest = el.scrollWidth - el.clientWidth - el.scrollLeft; el.scrollBy({ left: Math.min(rest, el.clientWidth * 0.66), behavior: "smooth" }); };
  const cols = WIDE.filter(([k]) => !LATER.includes(k) || all.some((r) => r[k] != null && r[k] !== "")), missing = LATER.length - cols.filter(([k]) => LATER.includes(k)).length;
  const value = (r, k) => (k === "year" ? <Year T={T} r={r} /> : k === "status" ? (r.status ? <Status T={T} r={r} /> : "") : LATER.includes(k) ? r[k] ?? "" : k === "left" && r.over ? <span title="SAP shows 0" style={{ color: hueText(T, HUE.over), fontWeight: 600 }}>Over by {full(-r.left)}</span> : full(r[k]));
  const total = (k) => (k === "left" && totals.left < -0.5 ? `Over by ${full(-totals.left)}` : full(totals[k])), sum = { ...head(T, {}), top: "var(--all-h1, 46px)", zIndex: 3, color: T.text, fontWeight: 700, fontSize: 13, padding: "8px 12px", ...NUM };
  return (<>
    <div ref={box} className="all-wide" onScrollCapture={(e) => sides(e.target)}>
      <DataTable T={T} phone={false} rows={rows} rowKey={(r) => r.id} rowProps={live} onRowClick={(r) => onOpen(r.id)} data-all-wide="" minWidth={312 + cols.reduce((a, c) => a + c[3], 0)}
        maxHeight="calc(var(--all-h, 700px) - var(--all-top, 0px) - 58px)" style={plain(T)}
        header={<thead>
          <tr ref={top}>
            <th scope="col" className="all-fix" aria-sort={sorted(sort, "name")} style={{ ...head(T, { width: 312 }), ...EDGE, left: 0, zIndex: 5 }}><Sort {...s} by="name" first="asc">Project</Sort><Own T={T}>project id, description</Own></th>
            {cols.map(([k, l, ps, w, kind]) => { const right = kind !== "text"; return <th key={k} scope="col" aria-sort={sorted(sort, k)} title={`In SAP: ${ps}`} style={head(T, { width: w, align: right ? "right" : "left" })}><Sort {...s} by={k} right={right} first={kind === "text" && k !== "year" ? "asc" : "desc"}>{l}</Sort><Own T={T}>{ps.replace("qty", "quantity") === l.toLowerCase() ? "\u00a0" : ps}</Own></th>; })}
          </tr>
          <tr>
            <td className="all-fix" style={{ ...sum, ...EDGE, left: 0, zIndex: 5 }}>Total of {totals.count.toLocaleString("en")} {totals.count === 1 ? "project" : "projects"}</td>
            {cols.map(([k, , , , kind]) => <td key={k} style={{ ...sum, textAlign: "right" }}>{kind ? "" : total(k)}</td>)}
          </tr>
        </thead>}
        columns={[{ key: "p", td: { ...EDGE, position: "sticky", left: 0, zIndex: 2 }, width: 312, render: (r) => <Project T={T} r={r} q={q} size={13.5} /> },
          ...cols.map(([k, , , w, kind]) => ({ key: k, width: w, align: kind === "text" ? "left" : "right", td: { ...NUM, fontSize: 13, color: LATER.includes(k) ? T.textSoft : T.text }, render: (r) => value(r, k) }))]} />
      <div className="all-more"><button type="button" onClick={on} aria-label="More columns" title="More columns" className="pmo-focusable" style={{ alignSelf: "flex-start", margin: "8px 6px 0 0", width: 30, height: 30, display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: R.pill, border: `1px solid ${T.borderStrong}`, background: T.surfaceRaised, color: T.text, cursor: "pointer" }}><ArrowRight size={15} /></button></div>
    </div>
    {missing > 0 && <p style={{ margin: 0, padding: "10px 16px 0", font: `400 12.5px/1.5 ${FONT.body}`, color: T.muted }}>Budget year, quantities and utilization arrive with the next sync.</p>}
  </>);
}
const Own = ({ T, children }) => <div style={{ font: `400 11px/1.4 ${FONT.body}`, letterSpacing: 0, textTransform: "none", color: T.muted, marginTop: 2 }}>{children}</div>;

function Cards({ T, rows, q, onOpen }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(330px, 100%), 1fr))", gap: SP.md }}>
      {rows.map((r, i) => { const p = live(r, i); return (
        <button key={r.id} type="button" {...p} onClick={() => onOpen(r.id)} className="all-card pmo-focusable" style={{ ...p.style, minWidth: 0, padding: "14px 15px 13px", borderRadius: R.lg, background: T.surface, border: `1px solid ${T.border}`, boxShadow: T.shadowSm }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}><div style={{ flex: 1, minWidth: 0 }}><Project T={T} r={r} q={q} size={15} /></div>{r.status && <Status T={T} r={r} style={{ flexShrink: 0 }} />}</div>
          <div style={{ font: `400 13px/1.45 ${FONT.body}`, color: T.textSoft, marginTop: 5 }}>{yearLabel(r.year)} · <Site T={T} r={r} q={q} />{r.org && ` · ${r.org}`}</div>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8, margin: "12px 0 8px" }}>
            <span style={{ font: `400 13px/1.3 ${FONT.body}`, color: T.muted }}>Released <b style={{ ...NUM, font: `700 19px/1.2 ${FONT.body}`, letterSpacing: "-.01em", color: r.released ? T.text : T.muted, marginLeft: 3 }}>{M(r.released)}</b></span>
            {pct(r.spent, r.released) && <span style={{ font: `400 13px/1.3 ${FONT.body}`, color: T.muted }}><b style={{ ...NUM, color: T.text, fontWeight: 650 }}>{pct(r.spent, r.released)}</b> spent</span>}
          </div>
          <Tube T={T} r={r} height={14} />
          {r.released || r.spent || r.ordered ? <Three T={T} r={r} named size={14} /> : <div style={{ font: `400 13px/1.4 ${FONT.body}`, color: T.muted, marginTop: 8 }}>{nothing("released", r)}</div>}
        </button>); })}
    </div>
  );
}

/** rows: everything shown, in order · all: every project (which columns SAP filled) · limit: how many are drawn. */
export const List = memo(function List({ T, compact, view, rows, all, totals, limit, onMore, q, sort, onSort, onOpen }) {
  const box = useRef(null), drawn = rows.slice(0, limit), more = rows.length - drawn.length, p = { T, rows: drawn, q, sort, onSort, onOpen };
  useLive(box);
  return (
    <div ref={box} data-tour="all-list" className={T.mode === "dark" ? undefined : "all-pale"} onKeyDown={(e) => { if (e.key === " " && e.target.matches("[data-all-row]")) { e.preventDefault(); e.target.click(); } }}>
      {compact ? <Cards {...p} /> : view === "all" ? <Wide {...p} all={all} totals={totals} /> : <Summary {...p} />}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: SP.md, padding: compact ? "16px 0 4px" : "12px 16px" }}>
        <span style={{ font: `400 13px/1.4 ${FONT.body}`, fontVariantNumeric: "lining-nums", color: T.muted }}>{more ? `Showing ${drawn.length.toLocaleString("en")} of ${rows.length.toLocaleString("en")}` : rows.length === 1 ? "1 project" : `All ${rows.length.toLocaleString("en")} projects shown`}</span>
        {more > 0 && <span style={{ display: "inline-flex", gap: SP.sm }}><Button T={T} variant="ghost" size={compact ? "md" : "sm"} onClick={() => onMore(limit + STEP_ROWS)} data-all-more="" style={compact ? { minHeight: 44 } : undefined}>Show {Math.min(more, STEP_ROWS)} more</Button>
          {more > STEP_ROWS && <Button T={T} variant="ghost" size={compact ? "md" : "sm"} onClick={() => onMore(Infinity)} data-all-every="" style={compact ? { minHeight: 44 } : undefined}>Show all {rows.length.toLocaleString("en")}</Button>}</span>}
      </div>
    </div>
  );
});
