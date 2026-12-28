// The filter bar of All Projects. It stays at the top while the list scrolls; on a phone it is the search and one Filters button.
import { Fragment, memo, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowDown, Check, ChevronDown, FileSpreadsheet, Search, SlidersHorizontal, X } from "lucide-react";
import { DATA, FONT, R, SP } from "../theme.js";
import { Button, Dialog, Input } from "../ui.jsx";
import { HeroSwitch, goldText, hueText } from "../ds.jsx";
import { NONE, chips, isOn, placeName, sentence, siteName } from "./view.js";
import { LINING, M, chosen, heightVar } from "./look.js";

const text = (T, size = 13, weight = 500) => ({ font: `${weight} ${size}px/1.35 ${FONT.body}`, color: T.text });

/** A filter with its own list: each choice, how many projects it would show, and a small bar for that number. rest: the button's words when nothing is chosen. */
function Pick({ T, what, none, rest = none, value, items, total, name = String, onChange, width }) {
  const [at, setAt] = useState(null), [cur, setCur] = useState(0), btn = useRef(null), pop = useRef(null), typed = useRef({ s: "", t: 0 });
  const all = [{ value: "", count: total }, ...items], label = (i) => (i.value ? name(i.value) : none), max = Math.max(1, ...items.map((i) => i.count)), open = !!at;
  const show = () => {
    // below the button; above it when the whole list only fits there
    const r = btn.current.getBoundingClientRect(), w = Math.max(r.width, 252), below = window.innerHeight - r.bottom - 20, above = r.top - 20, up = below < all.length * 36 + 12 && above > below;
    setCur(Math.max(0, all.findIndex((i) => i.value === value)));
    setAt({ left: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)), width: w, maxHeight: up ? above : below, ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }) });
  };
  const close = () => { setAt(null); btn.current?.focus({ preventScroll: true }); }, take = (i) => { onChange(i.value); close(); };
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (e.type === "resize" || !(btn.current?.contains(e.target) || pop.current?.contains(e.target))) setAt(null); };
    window.addEventListener("scroll", away, true); window.addEventListener("resize", away); document.addEventListener("pointerdown", away);
    return () => { window.removeEventListener("scroll", away, true); window.removeEventListener("resize", away); document.removeEventListener("pointerdown", away); };
  }, [open]);
  useEffect(() => { if (open) pop.current?.querySelector(`[data-i="${cur}"]`)?.scrollIntoView({ block: "nearest" }); }, [cur, open]);
  const key = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1, Home: -99, End: 99 }[e.key];
    if (!open) { if (step === 1 || step === -1) { e.preventDefault(); show(); } return; }
    if (step) { e.preventDefault(); setCur((c) => Math.max(0, Math.min(all.length - 1, c + step))); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); take(all[cur]); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Tab") setAt(null);
    else if (e.key.length === 1) { const t = typed.current; t.s = Date.now() - t.t > 900 ? e.key : t.s + e.key; t.t = Date.now(); const hit = all.findIndex((i) => label(i).toLowerCase().startsWith(t.s.toLowerCase())); if (hit >= 0) setCur(hit); }
  };
  return (<>
    <button ref={btn} type="button" role="combobox" aria-expanded={open} aria-haspopup="listbox" aria-label={`${what}: ${value ? name(value) : none}`} data-all-pick={what} onClick={() => (open ? setAt(null) : show())} onKeyDown={key} className="pmo-focusable all-pick"
      style={{ ...text(T, 13, value ? 600 : 500), display: "flex", alignItems: "center", gap: 6, width, height: 38, padding: "0 10px 0 12px", cursor: "pointer", textAlign: "left", color: value ? T.text : T.textSoft, background: value ? T.rowActive : T.inputBg, border: `1px solid ${open ? T.inputFocus : value ? T.borderAccent : T.inputBorder}`, borderRadius: R.md }}>
      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{value ? name(value) : rest}</span>
      <ChevronDown size={14} color={T.muted} aria-hidden="true" style={{ flexShrink: 0, transform: open ? "rotate(180deg)" : "none", transition: "transform .18s ease" }} />
    </button>
    {open && createPortal(
      <div ref={pop} role="listbox" aria-label={what} className="pmo-scale pmo-scroll" style={{ position: "fixed", zIndex: 1400, ...at, overflowY: "auto", padding: 5, background: `linear-gradient(${T.surfaceOver}, ${T.surfaceOver}), ${T.surface}`, border: `1px solid ${T.borderStrong}`, borderRadius: R.md, boxShadow: T.shadowLg }}>
        {all.map((i, n) => { const on = i.value === value; return (
          <div key={i.value || "all"} role="option" aria-selected={on} data-i={n} data-value={i.value} onMouseEnter={() => setCur(n)} onClick={() => take(i)}
            style={{ ...text(T, 13, on ? 650 : 500), display: "flex", alignItems: "center", gap: 8, minHeight: 36, padding: "0 10px", borderRadius: R.sm, cursor: "pointer", background: n === cur ? T.rowActive : "transparent", color: on || n === cur ? T.text : T.textSoft }}>
            <span style={{ flex: 1, minWidth: 0 }}>{label(i)}</span>
            {on && <Check size={14} color={goldText(T)} aria-hidden="true" style={{ flexShrink: 0 }} />}
            {i.value && <span aria-hidden="true" style={{ width: 44, height: 5, borderRadius: 5, background: T.border, flexShrink: 0 }}><span className="ds-grow" style={{ display: "block", height: "100%", width: `${(i.count / max) * 100}%`, minWidth: i.count ? 3 : 0, borderRadius: 5, background: T.gold }} /></span>}
            <span style={{ minWidth: 26, textAlign: "right", fontVariantNumeric: LINING, fontWeight: 600, color: T.textSoft }}>{i.count.toLocaleString("en")}</span>
          </div>); })}
      </div>, document.body)}
  </>);
}

const Over = ({ T, on, count, onClick, tall }) => (
  <button type="button" aria-pressed={on} data-all-over="" disabled={!on && !count} onClick={onClick} className="pmo-focusable all-pick"
    style={{ ...text(T, tall ? 14 : 13, 600), display: "inline-flex", alignItems: "center", gap: 7, height: tall ? 42 : 38, padding: tall ? "0 15px" : "0 12px", borderRadius: tall ? R.pill : R.md, cursor: on || count ? "pointer" : "default", whiteSpace: "nowrap", opacity: on || count ? 1 : .55,
      color: on ? hueText(T, DATA.danger) : T.textSoft, background: on ? `${DATA.danger}24` : T.inputBg, border: `1px solid ${on ? DATA.danger : T.inputBorder}` }}>
    <i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 3, background: DATA.danger }} />Above released <span style={{ fontVariantNumeric: LINING, color: on ? "inherit" : T.muted }}>{count}</span>
  </button>
);

/** How many projects the list shows. The picture above says their budget; once it is out of sight the bar says it too, as far as
 *  there is room: "138 projects · released 1,256.3M · 70% spent · 268.9M left". */
function Sentence({ T, totals, rest }) {
  const base = { margin: 0, font: `400 14px/1.55 ${FONT.body}`, color: T.textSoft, whiteSpace: "nowrap" };
  const part = ([before, figure, after], i) => <Fragment key={i}>{rest && <span aria-hidden="true" style={{ color: T.muted }}> · </span>}<span>{before}{before && figure && " "}
    {figure && <b key={figure} className="all-tick" {...(rest ? null : { "data-all-count": totals.count })} style={{ color: T.text, fontWeight: 700, fontVariantNumeric: LINING }}>{figure}</b>}{after && ` ${after}`}</span></Fragment>;
  return rest ? <p className="all-rest" style={base}>{sentence(totals, M).slice(1).map(part)}</p> : <p role="status" style={{ ...base, flexShrink: 0 }}>{sentence(totals, M).slice(0, 1).map(part)}</p>;
}

/** What is chosen, each with its own way out. The searched words stand in the search box already. */
function Chips({ T, f, set, pastSeen, tall }) {
  const on = chips({ ...f, q: "" }, pastSeen);
  return isOn(f) ? <>
    {on.map((c) => <button key={c.key} type="button" data-all-chip={c.key} aria-label={`Remove the filter ${c.label}`} onClick={() => set({ [c.key]: NONE[c.key] })} className="pmo-focusable pmo-fade all-pick"
      style={{ ...text(T, 13, 600), display: "inline-flex", alignItems: "center", gap: 5, height: tall ? 40 : 28, maxWidth: 260, minWidth: tall ? 0 : 56, padding: "0 8px 0 12px", borderRadius: R.pill, cursor: "pointer", color: goldText(T), background: `${T.gold}1F`, border: `1px solid ${T.gold}59` }}>
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.label}</span><X size={13} strokeWidth={2.4} aria-hidden="true" style={{ flexShrink: 0 }} /></button>)}
    <button type="button" data-all-clear="" onClick={() => set(NONE)} className="pmo-focusable" style={{ ...text(T, 13, 600), flexShrink: 0, minHeight: tall ? 40 : 0, padding: "4px 6px", border: 0, borderRadius: R.sm, background: "none", cursor: "pointer", color: T.textSoft, textDecoration: "underline", textUnderlineOffset: 3 }}>Clear all</button>
  </> : null;
}

const SORTS = [["released", "desc", "Largest release"], ["name", "asc", "Name, A to Z"], ["year", "desc", "Newest first"], ["year", "asc", "Oldest first"], ["spent", "desc", "Most spent"], ["ordered", "desc", "Most ordered"], ["left", "desc", "Most left"], ["left", "asc", "Most over"]];
const Choice = ({ T, on, count, children, onClick, ...rest }) => (
  <button {...rest} type="button" aria-pressed={on} onClick={onClick} className="pmo-focusable all-pick"
    style={{ ...text(T, 14, on ? 650 : 500), display: "inline-flex", alignItems: "center", gap: 7, minHeight: 42, padding: "0 15px", borderRadius: R.pill, cursor: "pointer", ...chosen(T, on) }}>
    {on && <Check size={15} aria-hidden="true" />}{children}{count != null && <span style={{ fontVariantNumeric: LINING, color: on ? "inherit" : T.muted }}>{count.toLocaleString("en")}</span>}
  </button>
);

const Group = ({ T, title, children }) => <section style={{ marginBottom: SP.xl }}><h3 style={{ ...text(T, 14, 650), margin: "0 0 10px" }}>{title}</h3><div style={{ display: "flex", flexWrap: "wrap", gap: SP.sm }}>{children}</div></section>;

function Sheet({ T, phone, f, set, facets, count, pastSeen, sort, setSort, onClose }) {
  const groups = [["year", "Fiscal year", facets.year, (v) => facets.year.find((y) => String(y.value) === String(v))?.label], ["org", "Organisation", facets.org, String], ["site", "Campus or site", facets.site, siteName], ["status", "Status in SAP", facets.status, String], ["place", "In the portal", facets.place, (p) => placeName(p, pastSeen)]];
  return (
    <Dialog T={T} isMobile={phone} width={620} icon={SlidersHorizontal} title="Filters" onClose={onClose} data-all-sheet=""
      footer={<><Button T={T} variant="ghost" onClick={() => set(NONE)} disabled={!isOn(f)} data-all-clear="">Clear all</Button><Button T={T} variant="gold" onClick={onClose} data-all-show="" style={{ flex: phone ? 1 : undefined }}>Show {count.toLocaleString("en")} {count === 1 ? "project" : "projects"}</Button></>}>
      {groups.map(([k, title, items, name]) => items.length > 0 && <Group key={k} T={T} title={title}>{items.map((i) => { const on = String(f[k] ?? "") === String(i.value); return <Choice key={i.value} T={T} on={on} count={i.count} data-all-choice={`${k}:${i.value}`} onClick={() => set({ [k]: on ? NONE[k] : i.value })}>{name(i.value)}</Choice>; })}</Group>)}
      {facets.anyOver && <Group T={T} title="Budget"><Over T={T} tall on={f.over} count={facets.over} onClick={() => set({ over: !f.over })} /></Group>}
      <Group T={T} title="Order of the list">{SORTS.map(([by, dir, label]) => <Choice key={label} T={T} on={sort.by === by && sort.dir === dir} data-all-order={`${by}:${dir}`} onClick={() => setSort({ by, dir })}>{label}</Choice>)}</Group>
    </Dialog>
  );
}

/** set: changes some filters · facets: what each filter offers now · busy: the Excel file is being made · onPs: down to SAP's own tables. */
export const FilterBar = memo(function FilterBar({ T, compact, phone, f, set, facets, totals, pastSeen, sort, setSort, view, onView, busy, onExcel, onPs }) {
  const bar = useRef(null), mark = useRef(null), [sheet, setSheet] = useState(false), many = chips({ ...f, q: "" }).length;
  useEffect(() => {
    // the bar is docked once the line above it has left the top of the page; its height tells the table head where to stop
    const io = new IntersectionObserver(([e]) => bar.current?.toggleAttribute("data-docked", !e.isIntersecting && e.boundingClientRect.top < (e.rootBounds?.top ?? 0) + 1), { root: bar.current.closest("[data-all-scroll]") }); io.observe(mark.current);
    const off = heightVar(bar.current, "--all-top", bar.current.parentElement);
    return () => { io.disconnect(); off(); };
  }, [compact]);
  const search = <Input T={T} icon={Search} value={f.q} onChange={(e) => set({ q: e.target.value })} onClear={() => set({ q: "" })} onKeyDown={(e) => { if (e.key === "Escape" && f.q) { e.preventDefault(); set({ q: "" }); } }}
    placeholder="Name, SAP ID or site…" aria-label="Search all projects" data-all-search="" autoComplete="off" spellCheck={false} enterKeyHint="search" style={{ flex: "1 1 220px", height: compact ? 44 : 38, padding: "0 12px", borderRadius: R.md }} />;
  const line = <div ref={mark} aria-hidden="true" style={{ height: 1, marginBottom: -1 }} />;
  const down = <button type="button" onClick={onPs} data-all-to-ps="" className="pmo-focusable" style={{ ...text(T, 13, 600), display: "inline-flex", alignItems: "center", gap: 4, minHeight: compact ? 40 : 0, padding: compact ? "0 0 0 8px" : "4px 7px", border: 0, borderRadius: R.sm, background: "none", cursor: "pointer", color: T.textSoft, whiteSpace: "nowrap" }}>SAP's own tables<ArrowDown size={14} aria-hidden="true" /></button>;
  if (compact) return (<>
    {line}
    <div ref={bar} className="all-bar" data-tour="all-filters" style={{ padding: "10px 0" }}>
      <div className="all-search" style={{ display: "flex", gap: SP.sm }}>{search}
        <button type="button" onClick={() => setSheet(true)} data-all-filters="" aria-haspopup="dialog" className="pmo-focusable all-pick" style={{ ...text(T, 14, 600), display: "inline-flex", alignItems: "center", gap: 7, height: 44, padding: "0 14px", borderRadius: R.md, cursor: "pointer", ...chosen(T, many > 0) }}>
          <SlidersHorizontal size={16} aria-hidden="true" />Filters{many > 0 && <span style={{ fontVariantNumeric: LINING }}>{many}</span>}</button></div>
    </div>
    <div style={{ padding: "0 0 12px" }}><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}><Sentence T={T} totals={totals} />{down}</div>
      {isOn(f) && <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: `0 ${SP.sm}px` }}><Chips T={T} f={f} set={set} pastSeen={pastSeen} tall /></div>}</div>
    {sheet && <Sheet T={T} phone={phone} f={f} set={set} facets={facets} count={totals.count} pastSeen={pastSeen} sort={sort} setSort={setSort} onClose={() => setSheet(false)} />}
  </>);
  return (<>
    {line}
    <div ref={bar} className="all-bar" data-tour="all-filters" style={{ padding: "14px 16px 11px", borderRadius: `${R.lg}px ${R.lg}px 0 0`, background: T.surface }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
        <div className="all-search" style={{ display: "flex", flex: "1 1 180px", minWidth: 0 }}>{search}</div>
        {facets.org.length > 1 && <span className="all-orgs" style={{ display: "inline-flex" }}><HeroSwitch T={T} onDark={false} value={f.org} onChange={(org) => set({ org })} data-all-orgs="" items={[["", "All"], ...facets.org.map((o) => [o.value, <Fragment key={o.value}>{o.value}<small style={{ font: "inherit", fontWeight: 500, fontVariantNumeric: LINING, opacity: .8 }}> {o.count.toLocaleString("en")}</small></Fragment>])]} /></span>}
        <Pick T={T} what="Campus or site" none="All sites" value={f.site} items={facets.site} total={facets.siteAll} name={siteName} onChange={(site) => set({ site })} width={134} />
        <Pick T={T} what="Status in SAP" none="Any status" value={f.status} items={facets.status} total={facets.statusAll} onChange={(status) => set({ status })} width={124} />
        <Pick T={T} what="In the portal" none="Everywhere" rest="Any portal list" value={f.place} items={facets.place} total={facets.placeAll} name={(p) => placeName(p, pastSeen)} onChange={(place) => set({ place })} width={134} />
        {facets.anyOver && <Over T={T} on={f.over} count={facets.over} onClick={() => set({ over: !f.over })} />}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 10 }}>
        {/* always one row, so choosing a year moves nothing: what finds no room wraps out of sight */}
        <div style={{ flex: "1 1 0", minWidth: 0, display: "flex", flexWrap: "wrap", height: 36, margin: "-2px -4px", padding: "0 4px", overflow: "hidden", lineHeight: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, height: 36, maxWidth: "100%" }}><Sentence T={T} totals={totals} /><Chips T={T} f={f} set={set} pastSeen={pastSeen} /></div>
          <div style={{ display: "flex", alignItems: "center", height: 36, paddingLeft: 4 }}><Sentence T={T} totals={totals} rest /></div>
        </div>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 12, flexShrink: 0 }}>{down}<HeroSwitch T={T} size="sm" onDark={false} value={view} onChange={onView} data-all-view="" items={[["summary", "Summary"], ["all", "All SAP columns"]]} />
          <Button T={T} variant="ghost" size="sm" icon={FileSpreadsheet} loading={busy} disabled={busy || !totals.count} onClick={onExcel} data-all-excel="" style={{ whiteSpace: "nowrap" }}>{busy ? "Preparing…" : <span><span className="all-long">Download as </span>Excel</span>}</Button></span>
      </div>
    </div>
  </>);
});
