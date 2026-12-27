import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { Presentation, FileDown, Link2, Play, ExternalLink, X, Search, Layers, Check, FileText } from "lucide-react";
import { TYPE, SP, R, MOTION, BRAND, DATA } from "./theme.js";
import { Input, useViewport } from "./ui.jsx";

/* ═══════════════════════════════════════════════════════════════════════════
   PMO PRESENTATIONS (PMO Workspace → Presentations, 16 Dec 2026, /preview/ only).
   The PMO's decks live on a separate static site (pmo-presentations.vercel.app);
   this view lists them and opens one inside the portal in a full-screen viewer.
   No database, no Supabase: the list is fixed here, the card images are copies
   of the decks' own slides in public/presentations/<id>-<n>.webp (0 = cover).
   ═══════════════════════════════════════════════════════════════════════════ */

export const SITE = "https://pmo-presentations.vercel.app/";
// One small page per deck (16 Dec 2026: 1.4-3.9 MB each instead of the 13.6 MB hub); fast=1 skips the deck's 1.4 s loader.
const deckUrl = (id) => `${SITE}${encodeURIComponent(id)}.html?deck=${encodeURIComponent(id)}`;
const viewUrl = (id) => `${deckUrl(id)}&fast=1`;
const WARM_MAX = 3;   // decks kept loaded in the background (least recently used goes first)
const IMG = (id, n) => `${import.meta.env.BASE_URL}presentations/${id}-${n}.webp`;

// sort: YYYY-MM(-DD) for newest-first ordering; null = undated (shown last, no date on the card).
export const DECKS = [
  { id: "pmo-dept", title: "PMO Department Overview", sub: "Project Management Office · IIMCT", date: "November 2026", sort: "2026-11", slides: 27, cat: "Portfolio reviews", pdf: "pdf/PMO-Department-Overview.pdf" },
  { id: "habits7", title: "The 7 Habits of Highly Effective People", sub: "Half-day PMO briefing · Signature Edition 4.0", date: "", sort: null, pos: 2, slides: 73, cat: "Training", pdf: "pdf/The-7-Habits-of-Highly-Effective-People.pdf" },
  { id: "pmbasics", title: "Basics of Project Management", sub: "PMO training · IIMCT", date: "28 Oct 2026", sort: "2026-10-28", slides: 52, cat: "Training", pdf: "pdf/Basics-of-Project-Management.pdf" },
  { id: "pmdcmz", title: "Review of PMDC Projects", sub: "Al-Mizan · IIMCT", date: "November 2026", sort: "2026-11", slides: 14, cat: "Projects", pdf: "pdf/Review-of-PMDC-Projects.pdf" },
  { id: "immod", title: "CAPEX Planning and Execution Report", sub: "SAP PS / IM", date: "December 2026", sort: "2026-12", slides: 16, cat: "Portfolio reviews", pdf: "pdf/CAPEX-Planning-and-Execution-Report.pdf" },
  { id: "pmreview", title: "Performance Review", sub: "One Month · September 2025", date: "September 2025", sort: "2025-09", slides: 15, cat: "Portfolio reviews", pdf: "pdf/Performance-Review.pdf" },
  { id: "mkswat", title: "Campus Shifting Malakand to Swat", sub: "Project Budget Status · PMO", date: "18 Nov 2026", sort: "2026-11-18", slides: 7, cat: "Projects", pdf: "pdf/Campus-Shifting-Malakand-to-Swat.pdf" },
  { id: "rhs", title: "PMO Operational Processes & Documentation Briefing", sub: "PMO Presentation for RHS Session", date: "March 2026", sort: "2026-03", slides: 23, cat: "Training", pdf: "pdf/PMO-Operational-Processes-Documentation-Briefing.pdf" },
  { id: "hds", title: "From Paper to Portal", sub: "HDS Smarter Workflows · Innovation Showcase · Session 2", date: "18 Dec 2026", sort: "2026-12-18", slides: 10, cat: "Showcases", pdf: "pdf/From-Paper-to-Portal.pdf" },
  { id: "habits7-v1", title: "The 7 Habits: Training Summary", sub: "Signature Edition 4.0 · earlier 25-slide version", date: "", sort: null, pos: 10, slides: 25, cat: "Training", pdf: "pdf/The-7-Habits-Training-Summary.pdf" },
];
const FRAMES = 4;

const CATS = [
  { key: "Portfolio reviews", color: BRAND.blueBright },
  { key: "Training", color: DATA.violet },
  { key: "Projects", color: DATA.positive },
  { key: "Showcases", color: BRAND.gold },
];
const catColor = (c) => (CATS.find(x => x.key === c) || {}).color || DATA.neutral;
const reduced = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// pos: a fixed place in the list (1 = first), set by the PMO; the others follow newest first.
const byDate = [...DECKS].filter(d => !d.pos).sort((a, b) => {
  if (!a.sort && !b.sort) return 0;
  if (!a.sort) return 1;
  if (!b.sort) return -1;
  return b.sort.localeCompare(a.sort);
});
const sorted = [...DECKS].filter(d => d.pos).sort((a, b) => a.pos - b.pos)
  .reduce((list, d) => { list.splice(Math.min(d.pos - 1, list.length), 0, d); return list; }, byDate);

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (_) { /* fall back */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta); return ok;
  } catch (_) { return false; }
}

/* ─── Card ──────────────────────────────────────────────────────────────── */
// The thumbnail plays through the deck's frames on its own while the card is on screen (staggered per card),
// faster under the pointer; it pauses off screen, in a hidden tab and under reduced motion.
function DeckCard({ T, d, i, onPresent, onCopy, onWarm }) {
  const [frame, setFrame] = useState(0);
  const [seen, setSeen] = useState(false);     // preview frames are fetched once the card is on screen
  const [hot, setHot] = useState(false);
  const ref = useRef(null);
  const color = catColor(d.cat);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (!("IntersectionObserver" in window)) { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => setSeen(v => v || e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    let vis = false;
    const io2 = new IntersectionObserver(([e]) => { vis = e.isIntersecting; }, { threshold: 0.35 });
    io2.observe(el);
    if (reduced()) return () => { io.disconnect(); io2.disconnect(); };
    let t = null;
    const tick = () => {
      if (vis && document.visibilityState === "visible") setFrame(f => (f + 1) % FRAMES);
      t = setTimeout(tick, el.dataset.hot === "1" ? 1100 : 2400);
    };
    const first = setTimeout(tick, 900 + (i % 6) * 420);
    return () => { io.disconnect(); io2.disconnect(); clearTimeout(first); clearTimeout(t); };
  }, [i]);
  const intent = () => { setHot(true); onWarm(d.id); };
  const btn = {
    display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, height: 32, padding: "0 12px",
    borderRadius: R.pill, border: `1px solid ${T.border}`, background: "transparent", color: T.text,
    fontSize: 12, fontWeight: 600, fontFamily: TYPE.body.fontFamily, cursor: "pointer", textDecoration: "none", whiteSpace: "nowrap",
  };
  return (
    <article ref={ref} data-deck={d.id} data-hot={hot ? "1" : "0"} className="pp-card pp-rise"
      onPointerEnter={intent} onPointerLeave={() => setHot(false)} onTouchStart={intent} onFocus={intent}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHot(false); }}
      style={{ "--cc": color, animationDelay: `${Math.min(i, 8) * 60}ms`, display: "flex", flexDirection: "column", minWidth: 0,
        borderRadius: R.lg, overflow: "hidden", border: `1px solid ${T.border}`, background: T.surface, boxShadow: T.shadow }}>
      <button type="button" className="pp-thumb pmo-focusable" onClick={() => onPresent(d)} aria-label={`Present ${d.title}`}
        style={{ position: "relative", display: "block", width: "100%", aspectRatio: "16 / 9", padding: 0, border: "none", cursor: "pointer", background: BRAND.navyDeep, overflow: "hidden" }}>
        {Array.from({ length: FRAMES }, (_, n) => (n === 0 || seen) && (
          <img key={n} src={IMG(d.id, n)} alt={n === 0 ? `Cover of ${d.title}` : ""} aria-hidden={n === 0 ? undefined : "true"}
            loading="lazy" decoding="async" width="640" height="360" data-frame={n}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: frame === n ? 1 : 0,
              transition: "opacity 650ms ease, transform 4s ease", transform: frame === n && frame !== 0 ? "scale(1.04)" : "scale(1)" }} />
        ))}
        <span aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, transparent 55%, rgba(6,16,30,0.55))" }} />
        <span className="pp-play" aria-hidden="true" style={{ position: "absolute", left: "50%", top: "50%", width: 54, height: 54, borderRadius: "50%",
          display: "grid", placeItems: "center", background: "rgba(11,39,64,0.72)", border: `1px solid ${BRAND.gold}88`, color: "#fff", backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }}>
          <Play size={22} style={{ marginLeft: 3 }} />
        </span>
        <span style={{ position: "absolute", left: 10, bottom: 9, display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 600, color: "#fff", fontFamily: TYPE.body.fontFamily }}>
          <Layers size={12} /> {d.slides} slides
        </span>
        <span aria-hidden="true" className="pp-dots" style={{ position: "absolute", right: 10, bottom: 11, display: "flex", gap: 4 }}>
          {Array.from({ length: FRAMES }, (_, n) => <span key={n} style={{ width: frame === n ? 14 : 5, height: 5, borderRadius: 3, background: frame === n ? BRAND.gold : "rgba(255,255,255,0.55)", transition: `width ${MOTION.base}, background ${MOTION.base}` }} />)}
        </span>
      </button>
      <div style={{ padding: "12px 14px 14px", display: "flex", flexDirection: "column", gap: 6, flex: 1, minWidth: 0, borderTop: `3px solid ${color}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{ ...TYPE.label, fontSize: 9.5, color: T.textOf(color), background: `${color}1F`, border: `1px solid ${color}44`, padding: "2px 8px", borderRadius: R.pill }}>{d.cat}</span>
          {d.date && <span style={{ ...TYPE.caption, color: T.muted }}>{d.date}</span>}
        </div>
        <h3 style={{ ...TYPE.h2, margin: 0, color: T.text, lineHeight: 1.3 }}>{d.title}</h3>
        <div style={{ ...TYPE.bodySm, color: T.muted, flex: 1 }}>{d.sub}</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
          <button type="button" data-act="present" className="pp-btn pmo-focusable" onClick={() => onPresent(d)}
            style={{ ...btn, border: "none", color: "#fff", background: `linear-gradient(135deg, ${BRAND.blue}, ${BRAND.navy})` }}>
            <Play size={13} /> Present
          </button>
          <a data-act="pdf" className="pp-btn pmo-focusable" href={SITE + d.pdf} target="_blank" rel="noopener noreferrer" download
            title={`Download the PDF of ${d.title}`} style={btn}>
            <FileDown size={13} /> PDF
          </a>
          <button type="button" data-act="copy" className="pp-btn pmo-focusable" onClick={() => onCopy(d)} title="Copy a link to this presentation" style={btn}>
            <Link2 size={13} /> Copy link
          </button>
        </div>
      </div>
    </article>
  );
}

/* ─── Viewer and stage ───────────────────────────────────────────────────── */
// Decks are loaded ahead (on the first card at idle, and on hover / touch / focus) in iframes that stay in
// one fixed layer: moving an iframe in the DOM reloads it, so opening a deck only changes its position and
// the deck is already there. Off-screen frames are throttled by the browser.
const BAR_H = 50;
function Stage({ warm, open, loaded, onLoaded, frames }) {
  return (
    <div aria-hidden={open ? undefined : "true"} data-pp="stage">
      {warm.map(id => {
        const on = open === id;
        const d = DECKS.find(x => x.id === id);
        return (
          <iframe key={id} ref={(el) => { if (el) frames.current[id] = el; else delete frames.current[id]; }}
            src={viewUrl(id)} title={d ? d.title : id} data-deck-frame={id} tabIndex={on ? 0 : -1}
            onLoad={() => onLoaded(id)} allow="fullscreen; clipboard-write" allowFullScreen
            style={on
              ? { position: "fixed", left: 0, right: 0, bottom: 0, top: `calc(${BAR_H}px + env(safe-area-inset-top, 0px))`, width: "100%", height: `calc(100% - ${BAR_H}px - env(safe-area-inset-top, 0px))`,
                  border: "none", zIndex: 1401, background: "#050C17", opacity: loaded[id] ? 1 : 0, transition: "opacity 300ms ease" }
              : { position: "fixed", left: "-300vw", top: 0, width: "100vw", height: `calc(100vh - ${BAR_H}px)`, border: "none", pointerEvents: "none", opacity: 0 }} />
        );
      })}
    </div>
  );
}

function Viewer({ d, onClose, compact, ready, frameEl }) {
  const [slow, setSlow] = useState(false);
  const closeBtn = useRef(null);
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") { e.preventDefault(); onClose(); } };
    window.addEventListener("keydown", onKey);
    const t = setTimeout(() => setSlow(true), 12000);
    const prev = document.activeElement;
    closeBtn.current?.focus();
    return () => { window.removeEventListener("keydown", onKey); clearTimeout(t); try { prev?.focus?.(); } catch (_) { /* ignore */ } };
  }, [onClose]);
  useEffect(() => {   // arrow keys go to the deck once it is showing
    if (!ready) return;
    const el = frameEl();
    try { el?.focus(); el?.contentWindow?.focus(); } catch (_) { /* cross-origin: focus() on the element is enough */ }
  }, [ready, frameEl]);
  const url = deckUrl(d.id);
  const barBtn = { display: "inline-flex", alignItems: "center", gap: 6, height: 32, padding: "0 12px", borderRadius: R.pill, border: "1px solid rgba(255,255,255,0.18)",
    background: "rgba(255,255,255,0.06)", color: "#fff", fontSize: 12, fontWeight: 600, fontFamily: TYPE.body.fontFamily, cursor: "pointer", textDecoration: "none", whiteSpace: "nowrap" };
  return (
    <div role="dialog" aria-modal="true" aria-label={`${d.title}, presentation`} data-pp="viewer" className="pp-viewer"
      style={{ position: "fixed", inset: 0, zIndex: 1400, display: "flex", flexDirection: "column", background: "#050C17" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: compact ? "0 10px" : "0 14px", height: BAR_H, boxSizing: "content-box", paddingTop: "env(safe-area-inset-top, 0px)",
        background: `linear-gradient(90deg, ${BRAND.navyDeep}, ${BRAND.navy})`, borderBottom: `1px solid ${BRAND.gold}55`, color: "#fff", flexShrink: 0 }}>
        <Presentation size={16} style={{ color: BRAND.gold, flexShrink: 0 }} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ ...TYPE.h3, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.title}</div>
          {!compact && <div style={{ ...TYPE.caption, color: "rgba(255,255,255,0.65)" }}>{d.slides} slides · {d.cat}{d.date ? ` · ${d.date}` : ""}</div>}
        </div>
        <a data-act="newtab" href={url} target="_blank" rel="noopener noreferrer" className="pmo-focusable" style={barBtn} title="Open in a new tab">
          <ExternalLink size={13} />{compact ? " New tab" : " Open in new tab"}
        </a>
        <button ref={closeBtn} type="button" data-act="close" onClick={onClose} aria-label="Close presentation" className="pmo-focusable"
          style={{ ...barBtn, width: 32, padding: 0, justifyContent: "center" }}>
          <X size={16} />
        </button>
      </div>
      <div style={{ position: "relative", flex: 1, minHeight: 0 }}>
        {!ready && (
          <div data-pp="loading" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", pointerEvents: slow ? "auto" : "none" }}>
            <div style={{ textAlign: "center", color: "#fff", padding: SP.lg }}>
              <div style={{ position: "relative", width: 260, maxWidth: "70vw", aspectRatio: "16 / 9", margin: "0 auto 16px", borderRadius: R.md, overflow: "hidden", boxShadow: "0 20px 50px -20px #000" }}>
                <img src={IMG(d.id, 0)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.85 }} />
                <span className="pp-sheen" aria-hidden="true" />
              </div>
              <div style={{ ...TYPE.h3, color: "#fff" }}>Opening {d.title}…</div>
              {slow && (
                <div style={{ ...TYPE.bodySm, color: "rgba(255,255,255,0.7)", marginTop: 8 }}>
                  Taking longer than usual. <a href={url} target="_blank" rel="noopener noreferrer" style={{ color: BRAND.gold }}>Open it in a new tab</a>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Page ──────────────────────────────────────────────────────────────── */
export function PmoPresentations({ T }) {
  const vp = useViewport();
  const compact = vp.isCompact;
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [open, setOpen] = useState(null);
  const [warm, setWarm] = useState([]);          // deck ids loaded in the background, most recent last
  const [loaded, setLoaded] = useState({});
  const frames = useRef({});
  const warmDeck = useCallback((id) => setWarm(w => {
    if (w.includes(id) || window.__PMO_SIM__) return w;   // the decks are on another site: the Simulation loads none
    const next = [...w, id];
    while (next.length > WARM_MAX) { const drop = next.find(x => x !== id && x !== open); if (!drop) break; next.splice(next.indexOf(drop), 1); }
    return next;
  }), [open]);
  const onLoaded = useCallback((id) => setLoaded(l => (l[id] ? l : { ...l, [id]: true })), []);
  const present = useCallback((d) => { if (window.__PMO_SIM__) return; warmDeck(d.id); setOpen(d.id); }, [warmDeck]);
  useEffect(() => {   // get the newest deck ready while the page settles (not on a data-saving connection)
    if (navigator.connection?.saveData) return;
    const t = setTimeout(() => warmDeck(sorted[0].id), 1200);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [toast, setToast] = useState(null);
  const toastT = useRef(null);
  useEffect(() => () => clearTimeout(toastT.current), []);

  const totals = useMemo(() => ({
    decks: DECKS.length, slides: DECKS.reduce((s, d) => s + d.slides, 0), pdfs: DECKS.filter(d => d.pdf).length,
  }), []);
  const counts = useMemo(() => Object.fromEntries(CATS.map(c => [c.key, DECKS.filter(d => d.cat === c.key).length])), []);
  const shown = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return sorted.filter(d => (cat === "all" || d.cat === cat) &&
      words.every(w => `${d.title} ${d.sub} ${d.cat} ${d.date}`.toLowerCase().includes(w)));
  }, [q, cat]);

  const onCopy = useCallback(async (d) => {
    const ok = await copyText(deckUrl(d.id));
    setToast(ok ? `Link copied: ${d.title}` : "Could not copy the link");
    clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(null), 2600);
  }, []);
  const close = useCallback(() => setOpen(null), []);
  const frameOf = useCallback(() => (open ? frames.current[open] : null), [open]);

  const cols = vp.width >= 1500 ? 4 : vp.width >= 1000 ? 3 : vp.width >= 640 ? 2 : 1;
  const chip = (key, label, color, n) => {
    const on = cat === key;
    return (
      <button key={key} type="button" data-chip={key} aria-pressed={on} onClick={() => setCat(key)} className="pp-chip pmo-focusable"
        style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 30, padding: "0 12px", borderRadius: R.pill, cursor: "pointer", whiteSpace: "nowrap",
          fontSize: 12, fontWeight: on ? 700 : 500, fontFamily: TYPE.body.fontFamily,
          border: `1px solid ${on ? color : "rgba(255,255,255,0.22)"}`, background: on ? `${color}33` : "rgba(255,255,255,0.06)", color: "#fff" }}>
        {key !== "all" && <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: "50%", background: color }} />}
        {label}<span style={{ opacity: 0.7, fontWeight: 500 }}>{n}</span>
      </button>
    );
  };

  return (
    <div className="pmo-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", background: T.pageFill }}>
      <div data-page="pmo-presentations" style={{ padding: compact ? SP.md : SP.xl, paddingTop: compact ? SP.sm : SP.md, display: "flex", flexDirection: "column", gap: compact ? SP.md : SP.lg }}>
        <style>{`
          @keyframes ppRise { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: none } }
          @keyframes ppGlow { 0%,100% { opacity: .45 } 50% { opacity: 1 } }
          @keyframes ppSheen { from { transform: translateX(-120%) } to { transform: translateX(120%) } }
          @keyframes ppToast { from { opacity: 0; transform: translate(-50%, 14px) } to { opacity: 1; transform: translate(-50%, 0) } }
          @keyframes ppIn { from { opacity: 0; transform: scale(.985) } to { opacity: 1; transform: none } }
          .pp-rise { animation: ppRise 560ms cubic-bezier(.2,.7,.2,1) both }
          .pp-card { transition: transform ${MOTION.base}, box-shadow ${MOTION.base}, border-color ${MOTION.base} }
          .pp-card:hover, .pp-card:focus-within { transform: translateY(-4px); box-shadow: 0 18px 36px -20px var(--cc), ${T.shadowLg}; border-color: color-mix(in srgb, var(--cc) 55%, transparent) !important }
          .pp-play { transform: translate(-50%, -50%) scale(.85); opacity: 0; transition: transform ${MOTION.base}, opacity ${MOTION.base} }
          .pp-card:hover .pp-play, .pp-thumb:focus-visible .pp-play { transform: translate(-50%, -50%) scale(1); opacity: 1 }
          @media (hover: none) { .pp-play { opacity: .9; transform: translate(-50%, -50%) scale(.9) } }
          .pp-btn { transition: transform ${MOTION.fast}, background ${MOTION.fast}, border-color ${MOTION.fast} }
          .pp-btn:hover { transform: translateY(-1px); border-color: ${T.borderStrong} !important; background: ${T.rowHover} }
          .pp-btn[data-act="present"]:hover { background: linear-gradient(135deg, ${BRAND.blueBright}, ${BRAND.navy}) !important }
          .pp-chip { transition: transform ${MOTION.fast}, background ${MOTION.fast} }
          .pp-chip:hover { transform: translateY(-1px) }
          .pp-viewer { animation: ppIn 240ms ease-out both }
          .pp-sheen { position: absolute; inset: 0; background: linear-gradient(100deg, transparent 30%, rgba(255,255,255,.28) 50%, transparent 70%); animation: ppSheen 1.4s ease-in-out infinite }
          @media (prefers-reduced-motion: reduce) {
            .pp-rise, .pp-viewer, .pp-sheen, .pp-glow { animation: none !important }
            .pp-card:hover, .pp-card:focus-within, .pp-btn:hover, .pp-chip:hover { transform: none }
          }
        `}</style>

        {/* Hero */}
        <div data-pp="hero" style={{ position: "relative", overflow: "hidden", borderRadius: R.xl, padding: compact ? SP.lg : SP.xl, color: "#fff", boxShadow: T.shadowLg,
          background: `radial-gradient(900px 320px at 100% 0%, ${BRAND.gold}33, transparent 60%), radial-gradient(700px 300px at 0% 100%, ${DATA.violet}38, transparent 60%), linear-gradient(135deg, ${BRAND.navyDeep}, ${BRAND.navy})` }}>
          <svg aria-hidden="true" width="420" height="300" viewBox="0 0 420 300" style={{ position: "absolute", right: -90, top: -110, opacity: 0.28 }}>
            {[0, 1, 2].map(i => (
              <rect key={i} className="pp-glow" x={70 + i * 36} y={40 + i * 30} width="260" height="146" rx="12" fill="none" stroke={BRAND.gold}
                strokeOpacity={0.6 - i * 0.15} strokeDasharray={i === 1 ? "4 8" : "none"} style={{ animation: `ppGlow ${3 + i}s ease-in-out infinite` }} />
            ))}
          </svg>
          <div style={{ position: "relative" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, ...TYPE.label, color: BRAND.gold, letterSpacing: 1.4 }}><Presentation size={13} /> PMO Workspace</div>
            <div style={{ ...TYPE.display, fontSize: compact ? 24 : 34, marginTop: 6, lineHeight: 1.12 }}>PMO Presentations</div>
            <div data-pp="counts" style={{ ...TYPE.bodySm, color: "rgba(255,255,255,0.78)", marginTop: 6 }}>
              {totals.decks} presentations · {totals.slides} slides · {totals.pdfs} PDFs
            </div>
          </div>
          <div style={{ position: "relative", display: "flex", flexWrap: "wrap", alignItems: "center", gap: SP.sm, marginTop: SP.lg }}>
            <div role="group" aria-label="Category" style={{ display: "flex", gap: 6, flexWrap: compact ? "nowrap" : "wrap", overflowX: compact ? "auto" : "visible", flex: compact ? "1 1 100%" : "1 1 auto", paddingBottom: compact ? 2 : 0 }}>
              {chip("all", "All", BRAND.gold, DECKS.length)}
              {CATS.map(c => chip(c.key, c.key, c.color, counts[c.key]))}
            </div>
            <div style={{ flex: compact ? "1 1 100%" : "0 1 280px", minWidth: 0 }}>
              <Input T={T} icon={Search} value={q} onChange={(e) => setQ(e.target.value)} onClear={() => setQ("")} placeholder="Search presentations…" full aria-label="Search presentations" />
            </div>
          </div>
        </div>

        {/* Grid */}
        {shown.length ? (
          <div data-pp="grid" style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: compact ? SP.md : SP.lg }}>
            {shown.map((d, i) => <DeckCard key={d.id} T={T} d={d} i={i} onPresent={present} onCopy={onCopy} onWarm={warmDeck} />)}
          </div>
        ) : (
          <div data-pp="empty" style={{ textAlign: "center", padding: SP.xxxl, color: T.muted, border: `1px dashed ${T.border}`, borderRadius: R.lg }}>
            <FileText size={28} style={{ opacity: 0.6 }} />
            <div style={{ ...TYPE.h3, color: T.text, marginTop: 8 }}>No presentation matches</div>
            <button type="button" onClick={() => { setQ(""); setCat("all"); }} className="pmo-focusable"
              style={{ marginTop: 10, background: "none", border: "none", color: T.textOf(BRAND.blue), cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Show all</button>
          </div>
        )}
        <div style={{ ...TYPE.caption, color: T.muted, textAlign: "center" }}>
          Presentations open from <a href={SITE} target="_blank" rel="noopener noreferrer" style={{ color: T.textOf(BRAND.blue) }}>pmo-presentations.vercel.app</a>. Copied links open there without signing in to the portal.
        </div>
      </div>

      {toast && (
        <div role="status" data-pp="toast" style={{ position: "fixed", left: "50%", bottom: compact ? 84 : 28, transform: "translateX(-50%)", zIndex: 1300,
          display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: R.pill, background: BRAND.navyDeep, color: "#fff",
          border: `1px solid ${DATA.positive}66`, boxShadow: T.shadowLg, fontSize: 13, fontWeight: 600, fontFamily: TYPE.body.fontFamily,
          animation: "ppToast 260ms ease-out both", maxWidth: "calc(100vw - 32px)" }}>
          <Check size={15} style={{ color: DATA.positive, flexShrink: 0 }} /><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{toast}</span>
        </div>
      )}
      <Stage warm={warm} open={open} loaded={loaded} onLoaded={onLoaded} frames={frames} />
      {open && <Viewer d={DECKS.find(x => x.id === open)} onClose={close} compact={compact} ready={!!loaded[open]} frameEl={frameOf} />}
    </div>
  );
}
