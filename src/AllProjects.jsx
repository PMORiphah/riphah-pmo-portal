// All Projects (PMO, 27 Dec 2026): every SAP project of every fiscal year, from the PMO's PS Dashboard sync, beside what the
// portal holds under the same ID. Read only. PMO and Head PMO; senior management when the PMO opens it (can_view_sap).
// The portal itself stays about FY 2026-27: nothing here feeds the dashboard, Projects or the reports.
import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Database, RefreshCw, SearchX } from "lucide-react";
import { SP, R } from "./theme.js";
import { Button, EmptyState, Skeleton, useViewport } from "./ui.jsx";
import { toast } from "./ds.jsx";
import { lastReading, loadAll, reading } from "./allProjects/load.js";
import { useFollow } from "./pmoSync.js";
import { shape, byYear, filterRows, sortRows, totals } from "./allProjects/data.js";
import { day } from "./allProjects/records.js";
import { NONE, chips, facets, isOn } from "./allProjects/view.js";
import { addLook, besideTheEdge, heightVar, vars } from "./allProjects/look.js";
import { YearsHero } from "./allProjects/YearsHero.jsx";
import { FilterBar } from "./allProjects/Filters.jsx";
import { List, STEP_ROWS } from "./allProjects/List.jsx";
import { PsTables } from "./allProjects/PsTables.jsx";
import { ProjectPage } from "./allProjects/ProjectPage.jsx";

addLook();
const calm = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// The figures stay ten minutes after the page is left, unless SAP has been read again since. The filters and the place in the list stay only when it was left through a
// project, so that coming back goes on where one was; from the menu the page starts afresh.
const FRESH = 10 * 60 * 1000, START = { f: NONE, sort: { by: "released", dir: "desc" }, view: "summary", limit: STEP_ROWS, open: null, y: 0 };
let kept = { who: null, d: null, at: 0, back: null };

export function AllProjectsPage({ T, session, supa, isCompact: compact, initialOpen, onInitialOpened, onOpenProject, onOpenPast }) {
  const phone = useViewport().isMobile, me = useRef(session); me.current = session;
  const [was] = useState(() => { if (kept.who !== session.user_id) kept = { who: session.user_id, d: null, at: 0, back: null }; const b = kept.back || START; kept.back = null; return b; });
  const [d, setD] = useState(kept.d), [err, setErr] = useState(null), [trying, setTrying] = useState(false), [busy, setBusy] = useState(false);
  const [f, setF] = useState(was.f), [sort, setSort] = useState(was.sort), [view, setView] = useState(was.view), [limit, setLimit] = useState(was.limit), [open, setOpen] = useState(initialOpen || was.open);
  const box = useRef(null), card = useRef(null), y = useRef(was.y), first = useRef(null), last = useRef(null);
  if (open) last.current = open;

  const load = useCallback(async () => {
    const k = kept; setTrying(true);
    try { k.d = await loadAll(supa, me.current.access_token); k.at = Date.now(); setD(k.d); setErr(null); } catch (e) { setErr(e?.message || "no answer"); }
    setTrying(false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!kept.d || Date.now() - kept.at > FRESH) load();
    else lastReading(supa, me.current.access_token).then((now) => { if (now !== reading(kept.d?.syncs[0])) load(); }).catch(() => {});   // no answer: what is here is minutes old
  }, [load]); // eslint-disable-line react-hooks/exhaustive-deps
  useFollow(async () => !!kept.d && (await lastReading(supa, me.current.access_token)) !== reading(kept.d.syncs[0]), load);
  useEffect(besideTheEdge, []);
  useEffect(() => { if (initialOpen) { setOpen(initialOpen); onInitialOpened?.(); } }, [initialOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => (d ? shape(d) : []), [d]), years = useMemo(() => byYear(rows), [rows]), all = useMemo(() => totals(rows), [rows]);
  const q = useDeferredValue(f.q), g = useMemo(() => ({ ...f, q }), [f.year, f.org, f.site, f.status, f.place, f.over, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const other = useMemo(() => filterRows(rows, { ...g, year: null }), [rows, g]), match = useMemo(() => (other.length === rows.length ? null : new Set(other.map((r) => r.id))), [other, rows]);
  const list = useMemo(() => sortRows(filterRows(other, { year: g.year }), sort.by, sort.dir), [other, g.year, sort]);
  const shown = useMemo(() => totals(list), [list]), offers = useMemo(() => facets(rows, g), [rows, g]), pastSeen = !!d?.past.length;
  const sync = useMemo(() => { const s = d?.syncs[0]; return s && { ...s, read_on: day(s.last_same_at || s.captured_at) }; }, [d]);   // figures that did not move since keep their first report's date
  const asked = useMemo(() => chips({ ...g, year: null }, pastSeen), [g, pastSeen]);

  const set = useCallback((part) => { setF((o) => ({ ...o, ...part })); setLimit(STEP_ROWS); }, []);
  const pick = useCallback((year) => set({ year }), [set]), order = useCallback((by, dir) => setSort({ by, dir }), []);
  const glide = (el) => el?.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" }), toPs = useCallback(() => glide(box.current.querySelector('[data-tour="all-ps"]')), []);
  const go = useCallback((id) => { y.current = box.current?.scrollTop || 0; first.current = id; setOpen(id); }, []);
  const back = () => { const at = list.findIndex((r) => r.id === open); if (at >= limit) setLimit(at + 20); setOpen(null); };
  const leave = (to) => (id) => { kept.back = { f, sort, view, limit, open, y: open ? y.current : box.current?.scrollTop || 0 }; to(id); };
  // all of SAP's columns fill the view under the bar and scroll inside it
  const look = useCallback((v) => { setView(v); if (v === "all") requestAnimationFrame(() => glide(card.current)); }, []);
  const excel = async () => {
    setBusy(true);
    try { await (await import("./allProjects/excel.js")).downloadAllProjects({ list, breakdowns: d.breakdowns, sapDate: sync?.read_on, filters: chips(g, pastSeen).map((c) => c.label).join(", "), pastSeen }); }
    catch { toast({ tone: "danger", title: "The Excel file could not be made", message: "Please try again." }); }
    setBusy(false);
  };

  // An SAP ID from a link or the search that is not among the projects: say so and show the list.
  const row = open && rows.find((r) => r.id === open), lost = open && d && !row;
  useEffect(() => { if (lost) { toast({ tone: "warning", title: `${open} is not among the SAP projects`, message: "Here are all of them." }); setOpen(null); } }, [lost]); // eslint-disable-line react-hooks/exhaustive-deps
  // Back from a project: the same place, its row marked for a moment; after stepping further, the row one stopped at. The keyboard goes on from it.
  useLayoutEffect(() => {
    const el = box.current, id = last.current; if (open || !d || !el) return;
    el.scrollTop = y.current; last.current = null;
    const at = id && el.querySelector(`[data-all-row="${CSS.escape(id)}"]`); if (!at) return;
    const seen = () => { const a = at.getBoundingClientRect(), b = el.getBoundingClientRect(), top = b.top + (card.current?.querySelector(".all-bar")?.offsetHeight || 0) + 40; return a.top >= top && a.bottom <= b.bottom; };
    if (id !== first.current && !seen()) at.scrollIntoView({ block: "center" });
    at.focus({ preventScroll: true });
    at.setAttribute("data-was", ""); setTimeout(() => at.removeAttribute("data-was"), 2100);
  }, [open, !d]); // eslint-disable-line react-hooks/exhaustive-deps
  // Other filters or another order, chosen from the bar in the middle of a long list: start again at its first row.
  const begun = useRef(false);
  useLayoutEffect(() => {
    if (!begun.current) { begun.current = !!d; return; }
    const el = box.current, by = card.current.getBoundingClientRect().top - el.getBoundingClientRect().top;
    if (by < 0) el.scrollTop += by;
    const wide = card.current.querySelector("[data-all-wide]"); if (wide) wide.scrollTop = 0;
  }, [g, sort, !d]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => heightVar(box.current, "--all-h", box.current), []);

  const gut = compact ? SP.md : SP.xl, gap = compact ? SP.lg : SP.xl, around = row && list.includes(row) ? list : rows, wider = f.q.trim() && isOn({ ...f, q: "" }) ? filterRows(rows, { q: f.q }).length : 0;
  const project = row && <ProjectPage T={T} session={session} supa={supa} compact={compact} row={row} list={around} sync={sync} onBack={back} onStep={setOpen} onOpenProject={leave(onOpenProject)} onOpenPast={leave(onOpenPast)} />;
  const shell = (kids) => <>{project}<div ref={box} className="pmo-scroll" data-all-scroll="" style={{ ...vars(T, gut), display: row ? "none" : "block", flex: 1, minHeight: 0, overflowX: "hidden", overflowY: "auto", background: T.pageFill }}><div data-page="allprojects" style={{ position: "relative", zIndex: 1, padding: `${gut}px ${gut}px 72px`, display: "flex", flexDirection: "column", gap }}>{kids}</div></div></>;
  if (!d && err) return shell(<EmptyState T={T} icon={Database} tone={T.warning} title="The SAP projects could not be loaded" message={navigator.onLine === false ? "This device is offline. Connect it, then try again." : "The database did not answer. Please try again in a moment."} action={<Button T={T} variant="ghost" icon={RefreshCw} loading={trying} disabled={trying} onClick={load} data-all-again="">Try again</Button>} />);
  if (!d) return shell(<Waiting T={T} compact={compact} />);
  if (!rows.length) return shell(<EmptyState T={T} icon={Database} title="No SAP projects yet" message="They appear here after the PMO's next sync with SAP." />);
  return shell(<>
      <YearsHero T={T} compact={compact} years={years} all={all} active={f.year} match={match} asked={asked} sync={sync} onPick={pick} onOpen={go} />
      <section ref={card} style={compact ? { minWidth: 0 } : { minWidth: 0, background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.lg, boxShadow: T.shadowSm }}>
        <FilterBar T={T} compact={compact} phone={phone} f={f} set={set} facets={offers} totals={shown} pastSeen={pastSeen} sort={sort} setSort={setSort} view={view} onView={look} busy={busy} onExcel={excel} onPs={toPs} />
        {list.length ? <List T={T} compact={compact} view={compact ? "summary" : view} rows={list} all={rows} totals={shown} limit={limit} onMore={setLimit} q={q} sort={sort} onSort={order} onOpen={go} />
          : <div data-all-none="" style={{ padding: "26px 0 34px" }}><EmptyState T={T} icon={SearchX} title="No project matches" message={wider ? `${wider === 1 ? "One project matches" : `${wider} projects match`} “${f.q.trim()}” when the other filters are off.` : "Try fewer words, or part of the SAP ID."}
            action={<div style={{ display: "flex", flexWrap: "wrap", gap: SP.sm, justifyContent: "center" }}>{wider > 0 && <Button T={T} variant="gold" onClick={() => set({ ...NONE, q: f.q })} data-all-wider="">Show {wider === 1 ? "it" : `all ${wider}`}</Button>}<Button T={T} variant="ghost" onClick={() => set(NONE)} data-all-clear="">Clear filters</Button></div>} /></div>}
      </section>
      {compact && <Button T={T} variant="ghost" full loading={busy} disabled={busy || !list.length} onClick={excel} data-all-excel="">{busy ? "Preparing…" : "Download as Excel"}</Button>}
      <PsTables T={T} phone={phone} breakdowns={d.breakdowns} sapDate={sync?.read_on} left={all.left} />
  </>);
}

/** The page's own shape while the figures are on their way. */
function Waiting({ T, compact }) {
  const card = { background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.lg };
  return (
    <div role="status" aria-label="Loading the SAP projects" style={{ display: "flex", flexDirection: "column", gap: compact ? SP.lg : SP.xl }}>
      <Skeleton T={T} h={compact ? 300 : 400} radius={R.xl} />
      <div style={card}>
        <div style={{ display: "flex", gap: SP.md, padding: SP.lg, borderBottom: `1px solid ${T.border}` }}><Skeleton T={T} h={38} radius={R.md} style={{ flex: 2 }} />{!compact && [150, 130, 130, 130].map((w, i) => <Skeleton key={i} T={T} w={w} h={38} radius={R.md} />)}</div>
        {Array.from({ length: 7 }, (_, i) => <div key={i} style={{ display: "flex", alignItems: "center", gap: SP.xl, padding: SP.lg, borderBottom: i < 6 ? `1px solid ${T.border}` : 0, opacity: 1 - i * 0.12 }}>
          <div style={{ flex: 1 }}><Skeleton T={T} w={110} h={11} /><Skeleton T={T} w={`${78 - (i * 13) % 34}%`} h={15} style={{ marginTop: 8 }} /></div>{!compact && <><Skeleton T={T} w={90} /><Skeleton T={T} w={70} h={18} /><Skeleton T={T} w={260} h={12} radius={R.pill} /></>}</div>)}
      </div>
    </div>
  );
}
