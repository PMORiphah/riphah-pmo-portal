// Fields for the project windows: a searchable list, a money box with commas, and % complete as a slider with
// quick steps (PMO, 22 Dec 2026).
import { useState, useRef, useEffect, useCallback, useMemo, useId } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search, Check } from "lucide-react";
import { TYPE, R, SP, FONT } from "./theme.js";
import { readMoney, toNumber } from "./projectDefaults.js";

/** items: [{ value, label, code, hint, group }]. Type to search name, code or hint. edge = another border colour; wrap = a long name takes a second line. */
export function SearchSelect({ T, value, items, onChange, placeholder = "Choose…", searchPlaceholder = "Search…", edge, wrap, style, ...rest }) {
  const [open, setOpen] = useState(false), [q, setQ] = useState(""), [cur, setCur] = useState(0), [rect, setRect] = useState(null);
  const btn = useRef(null), pop = useRef(null), inp = useRef(null), id = useId();      // id: tells a screen reader which entry is lit
  const picked = items.find((i) => String(i.value) === String(value || ""));
  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return items.filter((i) => words.every((w) => `${i.label} ${i.code || ""} ${i.hint || ""}`.toLowerCase().includes(w)));
  }, [items, q]);
  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect(); if (!r) return;
    const box = btn.current.closest(".pmo-scroll")?.getBoundingClientRect();      // scrolled out of its window: the list goes too
    if (box && (r.bottom < box.top || r.top > box.bottom)) { setOpen(false); return; }
    const w = Math.min(Math.max(r.width, 320), window.innerWidth - 16), below = window.innerHeight - r.bottom - 12, above = r.top - 12;
    const up = below < 260 && above > below, h = Math.min(360, up ? above : below);
    setRect({ left: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)), width: w, maxHeight: h, ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }) });
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    place(); setQ(""); setCur(Math.max(0, items.findIndex((i) => String(i.value) === String(value || ""))));
    const t = setTimeout(() => inp.current?.focus({ preventScroll: true }), 0);
    const doc = (e) => { if (!btn.current?.contains(e.target) && !pop.current?.contains(e.target)) setOpen(false); };
    window.addEventListener("scroll", place, true); window.addEventListener("resize", place); document.addEventListener("mousedown", doc);
    return () => { clearTimeout(t); window.removeEventListener("scroll", place, true); window.removeEventListener("resize", place); document.removeEventListener("mousedown", doc); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) pop.current?.querySelector(`[data-i="${cur}"]`)?.scrollIntoView({ block: "nearest" }); }, [cur, open, list.length]);
  const pick = (it) => { if (!it) return; onChange(it.value); setOpen(false); btn.current?.focus({ preventScroll: true }); };
  const onKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setCur((c) => Math.min(list.length - 1, c + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setCur((c) => Math.max(0, c - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); pick(list[cur]); }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false); btn.current?.focus({ preventScroll: true }); }
    else if (e.key === "Tab") { setOpen(false); btn.current?.focus({ preventScroll: true }); }      // the browser goes on from the field
  };
  let group = null;
  return (
    <>
      <button {...rest} ref={btn} type="button" role="combobox" aria-expanded={open} aria-haspopup="listbox" className="pmo-focusable"
        onClick={() => setOpen((o) => !o)} onKeyDown={(e) => { if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); setOpen(true); } }}
        style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", cursor: "pointer", background: T.inputBg,
          border: `1px solid ${open ? T.inputFocus : edge || T.inputBorder}`, borderRadius: R.sm, padding: "9px 11px", font: `400 13px ${FONT.body}`, color: picked ? T.text : T.muted, ...style }}>
        <span style={{ flex: 1, minWidth: 0, ...(wrap ? { overflowWrap: "anywhere", lineHeight: 1.35 } : { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) }}>{picked ? picked.label : placeholder}</span>
        {picked?.code && <span style={{ ...TYPE.caption, color: T.muted, fontVariantNumeric: "tabular-nums" }}>{picked.code}</span>}
        <ChevronDown size={14} color={T.muted} style={{ flexShrink: 0, transform: open ? "rotate(180deg)" : "none", transition: "transform .18s ease" }} />
      </button>
      {open && rect && createPortal(
        <div ref={pop} className="pmo-scale" style={{ position: "fixed", zIndex: 1400, ...rect, display: "flex", flexDirection: "column", background: T.surface,
          border: `1px solid ${T.borderStrong}`, borderRadius: R.md, boxShadow: T.shadowLg, overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderBottom: `1px solid ${T.border}`, flexShrink: 0 }}>
            <Search size={14} color={T.muted} />
            {/* 16 px so iPhones don't zoom in on focus. */}
            <input ref={inp} value={q} onChange={(e) => { setQ(e.target.value); setCur(0); }} onKeyDown={onKey} placeholder={searchPlaceholder} aria-label={searchPlaceholder}
              role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls={`${id}list`} aria-activedescendant={list[cur] ? `${id}${cur}` : undefined}
              style={{ flex: 1, minWidth: 0, border: 0, outline: "none", background: "transparent", color: T.text, font: `400 16px ${FONT.body}`, padding: "4px 0" }} />
          </div>
          <div role="listbox" id={`${id}list`} aria-label={searchPlaceholder} className="pmo-scroll" style={{ overflowY: "auto", padding: 4 }}>
            {list.length === 0 && <div style={{ ...TYPE.bodySm, color: T.muted, padding: "14px 12px" }}>Nothing matches “{q}”.</div>}
            {list.map((it, i) => {
              const head = it.group && it.group !== group ? it.group : null; group = it.group || group;
              const on = String(it.value) === String(value || "");
              return (
                <div key={it.value || "none"}>
                  {head && <div onMouseDown={(e) => e.preventDefault()} style={{ ...TYPE.label, color: T.muted, padding: "9px 10px 4px" }}>{head}</div>}
                  <div role="option" id={`${id}${i}`} aria-selected={on} data-i={i} data-value={it.value} onMouseEnter={() => setCur(i)} onClick={() => pick(it)}
                    style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 40, padding: "6px 10px", borderRadius: R.sm, cursor: "pointer", background: i === cur ? T.rowHover : "transparent" }}>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: "block", font: `${on ? 600 : 500} 13px/1.35 ${FONT.body}`, color: T.text }}>{it.label}</span>
                      {it.hint && <span style={{ ...TYPE.caption, color: T.muted }}>{it.hint}</span>}
                    </span>
                    {it.code && <span style={{ ...TYPE.caption, color: T.muted, fontVariantNumeric: "tabular-nums" }}>{it.code}</span>}
                    {on && <Check size={14} color={T.textOf(T.positive)} />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>, document.body)}
    </>
  );
}

const withCommas = (raw) => {
  const s = String(raw ?? "").replace(/,/g, ""); if (s === "" || +s === 0 && !s.includes(".")) return s === "" ? "" : String(+s || "");
  const [a, b] = s.split("."); return (a === "" ? "0" : a.replace(/\B(?=(\d{3})+(?!\d))/g, ",")) + (b === undefined ? "" : "." + b.slice(0, 2));
};
/** Full rupees with commas while typing; onChange gives the plain number text. `same` = [{ label, value }] one-press copies. */
export function MoneyField({ T, value, onChange, same = [], readable, inputStyle, ...rest }) {
  const el = useRef(null), [odd, setOdd] = useState(false);
  const type = (e) => {
    const t = e.target, digitsAfter = t.value.slice(t.selectionStart).replace(/[^\d.]/g, "").length;
    const raw = readMoney(t.value);
    setOdd(raw == null); if (raw != null) onChange(raw);
    // Keep the cursor where it was: count the digits to its right.
    requestAnimationFrame(() => {
      const i = el.current; if (!i || document.activeElement !== i) return;
      let n = 0, pos = i.value.length; while (pos > 0 && n < digitsAfter) { pos--; if (/[\d.]/.test(i.value[pos])) n++; }
      i.setSelectionRange(pos, pos);
    });
  };
  const n = toNumber(value);
  const offers = same.filter((s) => s.value > 0 && Math.abs(s.value - n) > 0.004);
  return (
    <div>
      <input {...rest} ref={el} inputMode="decimal" autoComplete="off" value={withCommas(value)} placeholder="0" onChange={type} style={{ ...inputStyle, fontVariantNumeric: "tabular-nums" }} />
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "2px 8px", minHeight: 24, marginTop: 3 }}>
        {n > 0 && <span style={{ ...TYPE.caption, color: T.textSoft, fontVariantNumeric: "tabular-nums" }}>{readable(n)}</span>}
        {odd && <span role="status" style={{ ...TYPE.caption, color: T.textOf(T.warning) }}>Not read as an amount: enter it in figures.</span>}
        {offers.map((s) => (
          <button key={s.label} type="button" data-same={s.label} onClick={() => onChange(String(s.value))} className="pmo-focusable"
            title={`Copy ${s.value.toLocaleString("en-US")} from ${s.label}`}
            style={{ border: `1px solid ${T.borderStrong}`, background: "transparent", color: T.textOf(T.blueBright), borderRadius: R.pill, padding: "3px 9px", cursor: "pointer", font: `600 11.5px ${FONT.body}` }}>
            = {s.label}
          </button>))}
      </div>
    </div>
  );
}

/** 0-100 slider with 0 / 25 / 50 / 75 / 100 and a number box. */
export function PercentField({ T, value, onChange, label = "% Complete" }) {
  const v = Math.max(0, Math.min(100, Math.round(toNumber(value))));
  const c = T.positive;
  return (
    <div role="group" aria-label={label}>
      <div style={{ display: "flex", alignItems: "center", gap: SP.md }}>
        <input type="range" min="0" max="100" step="5" value={v} onChange={(e) => onChange(+e.target.value)} aria-label={label} className="pmo-focusable"
          style={{ colorScheme: T.mode === "dark" ? "dark" : "light", flex: 1, minWidth: 0, height: 28, accentColor: c, cursor: "pointer" }} />
        <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
          <input type="number" min="0" max="100" value={value === 0 || value === "0" ? 0 : value} onChange={(e) => onChange(e.target.value === "" ? "" : Math.max(0, Math.min(100, +e.target.value)))} aria-label={`${label}, exact`}
            style={{ width: 62, background: T.inputBg, border: `1px solid ${T.inputBorder}`, borderRadius: R.sm, padding: "7px 6px", color: T.text, font: `600 14px ${FONT.body}`, textAlign: "right", outline: "none" }} />
          <span style={{ ...TYPE.bodySm, color: T.muted }}>%</span>
        </span>
      </div>
      <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
        {[0, 25, 50, 75, 100].map((s) => (
          <button key={s} type="button" onClick={() => onChange(s)} aria-pressed={v === s} className="pmo-focusable"
            style={{ flex: 1, minHeight: 32, borderRadius: R.sm, cursor: "pointer", font: `600 12px ${FONT.body}`, color: v === s ? T.textOf(c) : T.muted,
              background: v === s ? `${c}26` : T.inputBg, border: `1px solid ${v === s ? c : T.inputBorder}` }}>{s}%</button>))}
      </div>
    </div>
  );
}

/** One-press suggestions that follow the stage. */
export function StageTips({ T, help, onApply }) {
  if (!help.tips.length && !help.ask.length) return null;
  return (
    <div data-stage-tips="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: "9px 12px", borderRadius: R.sm, background: `${T.gold}14`, border: `1px solid ${T.gold}44` }}>
      {help.ask.length > 0 && <span style={{ ...TYPE.bodySm, color: T.textSoft }}>Still to enter: <b style={{ color: T.text }}>{help.ask.join(", ")}</b></span>}
      {help.tips.map((t) => (
        <button key={t.text} type="button" onClick={() => onApply(t.set)} className="pmo-focusable"
          style={{ minHeight: 32, border: `1px solid ${T.gold}77`, background: T.surface, color: T.goldText || T.text, borderRadius: R.pill, padding: "4px 12px", cursor: "pointer", font: `600 12px ${FONT.body}` }}>{t.text}</button>))}
    </div>
  );
}
