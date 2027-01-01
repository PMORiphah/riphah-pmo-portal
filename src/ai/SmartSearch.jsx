// Smart search (Super AI, preview only): the ⌘K / Ctrl+K palette over the whole
// portal. Instant local results (projects by name / ID / campus, SAP projects of
// every other year, pages this user can open), then, after 400 ms idle with 3+
// characters, Claude's results from the `ai` function's `search` action (documents,
// site photos, PDDs, past projects).
// Everything the reply holds is already scoped by RLS under the user's own token.
// Lazy chunk, loaded only when AI_ON; the production build keeps GlobalSearch.
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { Search, X, FolderOpen, FileText, Image as ImageIcon, ClipboardCheck, History, Clock,
         ArrowUpRight, CornerDownLeft, RotateCcw, Sparkles, LayoutGrid, LibraryBig } from "lucide-react";
import { TYPE, SP, R, MOTION, STAGE_META, STEP } from "../theme.js";
import { Badge } from "../ui.jsx";
import { AiBadge, AiThinking, AiEmpty, aiTokens, aiModelLabel } from "../aikit.jsx";
import { goldText, fmtM } from "../ds.jsx";
import { useEscape } from "../useEscape.js";
import { aiCall } from "../aiApi.js";
import { ClaudeAway, claudeAway } from "./ClaudeAway.jsx";
import { modelLabel } from "./modelName.js";
import { key as idKey, startYear, yearLabel, yearShort } from "../allProjects/data.js";

const TYPES = {
  project:      { label:"Project",      icon:FolderOpen,     tone:(T) => T.blueBright },
  past_project: { label:"Past project", icon:History,        tone:(T) => T.violet || T.blueBright },
  document:     { label:"Document",     icon:FileText,       tone:(T) => T.gold },
  photo:        { label:"Site photo",   icon:ImageIcon,      tone:(T) => T.teal || T.positive },
  pdd:          { label:"PDD",          icon:ClipboardCheck, tone:(T) => T.warning },
  page:         { label:"Page",         icon:LayoutGrid,     tone:(T) => T.muted },
};

const words = (q) => q.trim().toLowerCase().split(/\s+/).filter(Boolean);
/** How well a project's ID and name answer what was typed: the ID first, then the start of the name. */
const fit = (code, name, t) => (code === t ? 100 : code.startsWith(t) ? 60 : 0) + (name.startsWith(t) ? 40 : name.includes(t) ? 20 : 0);

/** Gold-marked matches of the query words inside `text` (React nodes, never HTML). */
function Hi({ T, text, q }) {
  const s = String(text ?? "");
  const ws = words(q).filter((w) => w.length > 1).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!ws.length) return s;
  const parts = s.split(new RegExp(`(${ws.join("|")})`, "ig"));
  return parts.map((p, i) => (i % 2
    ? <mark key={i} style={{ background:`${T.gold}33`, color:"inherit", borderRadius:3, padding:"0 1px" }}>{p}</mark>
    : p));
}

function readRecent() {
  try { return JSON.parse(localStorage.getItem("pmo_recent_projects") || "[]").slice(0, 4); } catch (_) { return []; }
}
function remember(p) {
  try {
    const entry = { id:p.id, code:p.code, name:p.name };
    const prev = JSON.parse(localStorage.getItem("pmo_recent_projects") || "[]").filter((x) => x.id !== entry.id);
    localStorage.setItem("pmo_recent_projects", JSON.stringify([entry, ...prev].slice(0, 8)));
  } catch (_) { /* private browsing: history does not persist */ }
}

/**
 * props: T, session, supa, open, onClose, isCompact, pages=[{id,label,Icon}],
 *        go: { project(id), past(id), sap(sapId), page(id), doc(result), photo(result), pdd(id) }
 */
export default function SmartSearch({ T, session, supa, open, onClose, isCompact, pages = [], go }) {
  const a = aiTokens(T);
  const [q, setQ] = useState("");
  const [rows, setRows] = useState(null);
  const [sap, setSap] = useState(null), askedSap = useRef(false);
  const [cursor, setCursor] = useState(0);
  const [recent, setRecent] = useState([]);
  const [ai, setAi] = useState({ state:"idle", q:"", results:[], error:null, at:0, ms:null });
  const cache = useRef(new Map());
  const ctrl = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const token = session?.access_token;

  // Projects once per open session of the palette (small table; RLS-scoped).
  useEffect(() => {
    if (!open || rows) return;
    supa("/rest/v1/projects?select=id,code,name,campus,workflow_stage,bac,df_recommended_amount,portfolio&order=code.asc", {}, token)
      .then((r) => setRows(Array.isArray(r) ? r : [])).catch(() => setRows([]));
  }, [open, rows, supa, token]);

  useEffect(() => {
    if (!open) { ctrl.current?.abort(); return; }
    setQ(""); setCursor(0); setRecent(readRecent()); setAi({ state:"idle", q:"", results:[], error:null, at:0, ms:null });
    setTimeout(() => inputRef.current?.focus(), 40);
  }, [open]);

  // Body scroll stays put behind a full-screen sheet on phones.
  useEffect(() => {
    if (!open || !isCompact) return;
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open, isCompact]);

  const term = q.trim();
  const projects = useMemo(() => {
    if (!rows || !term) return [];
    const ws = words(term), t = term.toLowerCase(), out = [];
    for (const p of rows) {
      const code = String(p.code || "").toLowerCase(), name = String(p.name || "").toLowerCase();
      const hay = `${code} ${name} ${String(p.campus || "").toLowerCase()} ${(STAGE_META[p.workflow_stage]?.label || "").toLowerCase()}`;
      if (!ws.every((w) => hay.includes(w))) continue;
      out.push({ p, s: fit(code, name, t) });
    }
    out.sort((x, y) => y.s - x.s || String(x.p.code || "").localeCompare(String(y.p.code || "")));
    return out.slice(0, 8).map((x) => x.p);
  }, [rows, term]);

  // The other years, for whoever has the All Projects page: read once, with the first letter typed.
  const allYears = pages.some((pg) => pg.id === "allprojects");
  useEffect(() => {
    if (!open || !allYears || !term || askedSap.current) return;
    askedSap.current = true;
    supa("/rest/v1/sap_projects?select=sap_id,description,launch_year,released&removed=is.false&order=released.desc", {}, token)
      .then((r) => setSap(Array.isArray(r) ? r : [])).catch(() => setSap([]));
  }, [open, allYears, term, supa, token]);
  const earlier = useMemo(() => {
    if (!sap || !rows || !term) return { list:[], of:0 };
    const ours = new Set(rows.map((p) => idKey(p.code))), ws = words(term), t = term.toLowerCase(), out = [];
    for (const p of sap) {
      if (ours.has(idKey(p.sap_id))) continue;
      const code = String(p.sap_id).toLowerCase(), name = String(p.description || "").toLowerCase(), y = startYear(p.launch_year);
      if (ws.every((w) => `${code} ${name} ${y ? `${yearLabel(y)} ${yearShort(y)}` : ""}`.toLowerCase().includes(w))) out.push({ p, y, s: fit(code, name, t) });
    }
    return { list: out.sort((a, b) => b.s - a.s).slice(0, 6), of: out.length };   // equal matches stay in the order they came: largest release first
  }, [sap, rows, term]);

  const pageHits = useMemo(() => {
    if (!term) return pages.slice(0, 6);
    const ws = words(term);
    return pages.filter((pg) => ws.every((w) => pg.label.toLowerCase().includes(w))).slice(0, 4);
  }, [pages, term]);

  // Claude: 400 ms after the last keystroke, 3+ characters, newest query wins. When Claude gave no answer the matches come unsorted and `no` says
  // why; `again` (Try again, Use Gemini) asks once more while they stay. Gemini only for the one search where a person chose it.
  const runAi = useCallback((query, again, gemini) => {
    const key = query.toLowerCase();
    if (!again && cache.current.has(key)) { setAi({ state:"done", q:query, ...cache.current.get(key), error:null }); return; }
    ctrl.current?.abort();
    const c = new AbortController(); ctrl.current = c;
    setAi((s) => (again && s.q === query && s.results.length ? { ...s, busy:true, error:null }
      : { state:"loading", q:query, results:[], error:null, at: s.state === "loading" && s.at ? s.at : Date.now(), ms:null, model: gemini ? "gemini" : null }));
    aiCall(supa, token, "search", { q:query, ...(gemini ? { gemini:true } : {}) }, { signal:c.signal })
      .then((r) => {
        if (c.signal.aborted) return;
        const results = Array.isArray(r.results) ? r.results.filter((x) => x && x.type && (x.id || x.project_id)) : [];
        const v = { results, ms:r.ms ?? r.clientMs, model:r.model, no: claudeAway({ ok:false, ...r.claude }) };
        if (!v.no) cache.current.set(key, v);
        setAi({ state:"done", q:query, ...v, error:null, at:0 });
      })
      .catch((e) => {
        if (c.signal.aborted || e?.name === "AbortError") return;
        const no = claudeAway(e), error = no ? null : e?.message || "Smart search is not available right now.";
        setAi((s) => (s.busy ? { ...s, busy:false, no: no || s.no, error } : { state:"error", q:query, results:[], no, error, at:0, ms:null }));
      });
  }, [supa, token]);

  useEffect(() => {
    if (!open) return;
    if (term.length < 3) { ctrl.current?.abort(); setAi({ state:"idle", q:"", results:[], error:null, at:0, ms:null }); return; }
    if (cache.current.has(term.toLowerCase())) { runAi(term); return; }
    setAi((s) => (s.state === "loading" ? { ...s, q:term } : { state:"loading", q:term, results:[], error:null, at:Date.now(), ms:null }));
    const t = setTimeout(() => runAi(term), 400);
    return () => clearTimeout(t);
  }, [term, open, runAi]);

  const localIds = useMemo(() => new Set(projects.map((p) => p.id)), [projects]);
  const aiResults = ai.state === "done" && ai.q === term
    ? ai.results.filter((r) => !(r.type === "project" && localIds.has(r.id)))
    : [];

  // One flat list, so arrows move through every section in order.
  const flat = useMemo(() => {
    const f = [];
    if (!term) recent.forEach((r) => f.push({ kind:"recent", r }));
    projects.forEach((p) => f.push({ kind:"project", p }));
    earlier.list.forEach(({ p }) => f.push({ kind:"sap", p }));
    pageHits.forEach((pg) => f.push({ kind:"page", pg }));
    aiResults.forEach((r) => f.push({ kind:"ai", r }));
    return f;
  }, [term, recent, projects, earlier, pageHits, aiResults]);

  useEffect(() => { setCursor(0); }, [term]);
  useEffect(() => { if (cursor >= flat.length) setCursor(Math.max(0, flat.length - 1)); }, [flat.length, cursor]);
  useEffect(() => { listRef.current?.querySelector(`[data-idx="${cursor}"]`)?.scrollIntoView({ block:"nearest" }); }, [cursor]);

  const pick = (it) => {
    if (!it) return;
    if (it.kind === "recent") { remember(it.r); go.project(it.r.id); }
    else if (it.kind === "project") { remember(it.p); go.project(it.p.id); }
    else if (it.kind === "sap") go.sap(it.p.sap_id);
    else if (it.kind === "page") go.page(it.pg.id);
    else {
      const r = it.r;
      if (r.type === "project") go.project(r.id);
      else if (r.type === "past_project") go.past(r.id);
      else if (r.type === "document") go.doc(r);
      else if (r.type === "photo") go.photo(r);
      else if (r.type === "pdd") go.pdd(r.id);
    }
    onClose();
  };

  const onKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(flat.length - 1, c + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(0, c - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); pick(flat[cursor]); }
    else if (e.key === "Escape") { e.preventDefault(); onClose(); }
  };

  // Esc closes from anywhere in the palette (not only the input), on the shared window stack.
  useEscape(onClose, open);

  // Keep focus inside the dialog: a click on a result row or empty space leaves it in the input, Tab wraps.
  const keepFocus = (e) => { if (!e.target.closest("button, a, input, select, textarea, [tabindex]")) { e.preventDefault(); inputRef.current?.focus(); } };
  const trapTab = (e) => {
    if (e.key !== "Tab") return;
    const els = [...e.currentTarget.querySelectorAll("button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])")]
      .filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!els.length) return;
    const first = els[0], last = els[els.length - 1], cur = document.activeElement;
    if (e.shiftKey && (cur === first || !e.currentTarget.contains(cur))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (cur === last || !e.currentTarget.contains(cur))) { e.preventDefault(); first.focus(); }
  };

  if (!open) return null;

  let idx = -1;
  // A plain function (not a component), so rows are not remounted on every render.
  const Row = ({ k, item, icon: Icon, tone, title, code, meta, snippet, why, right, typeLabel }) => {
    idx += 1;
    const i = idx, on = i === cursor;
    return (
      <div key={k} role="option" aria-selected={on} data-idx={i} data-ss-item="" data-ss-type={typeLabel}
        onMouseEnter={() => setCursor(i)} onClick={() => pick(item)}
        className={item.kind === "ai" ? "ai-rise" : undefined}
        style={{ display:"flex", alignItems:"flex-start", gap:SP.md, cursor:"pointer",
          padding:`${SP.sm}px ${isCompact ? SP.md : SP.lg}px`, margin:"0 6px", borderRadius:R.md,
          background: on ? T.rowActive || T.rowHover : "transparent",
          boxShadow: on ? `inset 2px 0 0 ${tone}` : "none",
          animationDelay: item.kind === "ai" ? `${Math.min(8, i) * 40}ms` : undefined,
          transition:`background ${MOTION.fast}` }}>
        <span aria-hidden="true" style={{ width:30, height:30, borderRadius:R.sm, flexShrink:0, marginTop:1,
          display:"flex", alignItems:"center", justifyContent:"center",
          background:`${tone}${T.mode === "light" ? "16" : "1F"}`, border:`1px solid ${tone}40` }}>
          <Icon size={14} color={T.textOf ? T.textOf(tone) : tone} strokeWidth={2} />
        </span>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ display:"flex", alignItems:"baseline", gap:8, minWidth:0 }}>
            <span style={{ ...TYPE.bodySm, color:T.text, fontWeight: on ? 600 : 500, minWidth:0,
              ...(isCompact ? { display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }
                : { overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }) }}><Hi T={T} text={title} q={term} /></span>
            {code && <span style={{ ...TYPE.mono, fontSize:10.5, color:T.muted, flexShrink:0, whiteSpace:"nowrap" }}>{code}</span>}
          </div>
          {meta && <div style={{ ...TYPE.caption, color:T.dim, marginTop:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{meta}</div>}
          {snippet && <div style={{ fontSize:12.5, lineHeight:1.5, color:T.textSoft, marginTop:3,
            display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }}><Hi T={T} text={snippet} q={term} /></div>}
          {why && <div style={{ display:"flex", gap:5, alignItems:"flex-start", marginTop:3, fontSize:11.5, lineHeight:1.45, color:a.indigoInk }}>
            <Sparkles size={11} style={{ flexShrink:0, marginTop:2 }} aria-hidden="true" /><span style={{ minWidth:0 }}>{why}</span></div>}
        </div>
        {right}
        {on && !isCompact && <CornerDownLeft size={13} color={T.dim} style={{ flexShrink:0, marginTop:8 }} aria-hidden="true" />}
      </div>
    );
  };

  const Head = ({ children, extra }) => (
    <div style={{ display:"flex", alignItems:"center", gap:8, padding:`${SP.md}px ${isCompact ? SP.md : SP.lg}px 4px` }}>
      <span style={{ ...TYPE.label, color:T.dim }}>{children}</span>{extra}
    </div>
  );

  const stageBadge = (p) => {
    const st = STAGE_META[p.workflow_stage];
    return st ? <Badge T={T} color={st.color} size="sm">{st.label}</Badge> : null;
  };
  const amount = (p) => (
    <span style={{ ...TYPE.bodySm, fontWeight:700, minWidth:58, textAlign:"right", whiteSpace:"nowrap", flexShrink:0, marginTop:5,
      color: +p.bac > 0 ? goldText(T) : T.dim, fontVariantNumeric:"tabular-nums" }}>{fmtM(p.bac || p.df_recommended_amount)}</span>);

  const nothingLocal = term && !projects.length && !earlier.list.length && !pageHits.length;
  const aiActive = term.length >= 3;

  const panel = (
    <div role="dialog" aria-modal="true" aria-label="Smart search" data-smart-search="" onMouseDown={keepFocus} onKeyDown={trapTab}
      className={isCompact ? "ask-sheet" : "pmo-scale"}
      style={{ width:"100%", maxWidth: isCompact ? "none" : 720, background:T.surface,
        border: isCompact ? "none" : "1px solid transparent",
        ...(isCompact ? {} : { background:`linear-gradient(${T.surface}, ${T.surface}) padding-box, ${a.edge} border-box` }),
        borderRadius: isCompact ? 0 : R.xl, boxShadow: isCompact ? "none" : `${T.shadowLg}, 0 0 60px -24px ${a.indigo}`,
        overflow:"hidden", display:"flex", flexDirection:"column",
        height: isCompact ? "100%" : undefined, maxHeight: isCompact ? "100%" : "74vh" }}>
      <div style={{ display:"flex", alignItems:"center", gap:SP.sm,
        padding: isCompact ? `calc(env(safe-area-inset-top, 0px) + ${SP.sm}px) ${SP.sm}px ${SP.sm}px ${SP.md}px` : `${SP.md}px ${SP.lg}px`,
        borderBottom:`1px solid ${T.border}` }}>
        <Search size={17} color={a.goldInk} style={{ flexShrink:0 }} aria-hidden="true" />
        <input ref={inputRef} data-tour="search-input" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
          aria-label="Search the portal" role="combobox" aria-expanded="true" aria-controls="pmo-ss-list"
          placeholder={isCompact ? "Projects, documents, photos…" : "Search projects, documents, site photos, PDDs, pages…"}
          enterKeyHint="go"
          style={{ flex:1, minWidth:0, background:"none", border:"none", outline:"none",
            fontFamily:TYPE.body.fontFamily, fontSize: isCompact ? 16 : 15, color:T.text }} />
        {!isCompact && <AiBadge T={T} label="Smart search" live={ai.state === "loading"} />}
        {isCompact
          ? <button type="button" onClick={onClose} aria-label="Close search" className="pmo-focusable"
              style={{ background:"none", border:"none", padding:8, color:T.muted, cursor:"pointer" }}><X size={18} /></button>
          : <kbd style={{ ...TYPE.caption, color:T.dim, border:`1px solid ${T.border}`, borderRadius:R.sm,
              padding:"2px 6px", background:T.pageAlt, flexShrink:0 }}>Esc</kbd>}
      </div>

      <div ref={listRef} id="pmo-ss-list" role="listbox" aria-label="Results" className="pmo-scroll"
        style={{ overflowY:"auto", overflowX:"hidden", flex:1, paddingBottom:SP.sm }}>
        {!term && recent.length > 0 && <Head>Recent</Head>}
        {!term && recent.map((r) => Row({ k:`r-${r.id}`, item:{ kind:"recent", r }, icon:Clock, tone:T.gold, title:r.name,
          code: r.code && r.code !== "-" ? r.code : null, typeLabel:"recent" }))}

        {term && rows === null && <div style={{ padding:SP.lg, ...TYPE.caption, color:T.dim }}>Loading projects…</div>}
        {projects.length > 0 && <Head extra={<span style={{ ...TYPE.caption, color:T.dim }}>· instant</span>}>{allYears ? "FY 2026-27 projects" : "Projects"}</Head>}
        {projects.map((p) => Row({ k:`p-${p.id}`, item:{ kind:"project", p }, icon:FolderOpen, tone:T.blueBright, title:p.name,
          code: p.code && p.code !== "-" ? p.code : null, typeLabel:"project",
          meta: [p.campus, p.portfolio === "investment" ? "Investment" : null].filter(Boolean).join(" · ") || null,
          right: <div style={{ display:"flex", alignItems:"center", gap:SP.sm, flexShrink:0 }}>
            {!isCompact && stageBadge(p)}{amount(p)}</div> }))}

        {earlier.list.length > 0 && <Head extra={<span style={{ ...TYPE.caption, color:T.dim }}>· budget released{earlier.of > earlier.list.length ? `, first ${earlier.list.length} of ${earlier.of}` : ""}</span>}>All years</Head>}
        {earlier.list.map(({ p, y }) => Row({ k:`s-${p.sap_id}`, item:{ kind:"sap", p }, icon:LibraryBig, tone:STEP.released, title:p.description || p.sap_id,
          code:p.sap_id, typeLabel:"sap", meta:yearLabel(y), right:amount({ bac:p.released }) }))}

        {pageHits.length > 0 && <Head>{term ? "Pages" : "Go to"}</Head>}
        {pageHits.map((pg) => Row({ k:`g-${pg.id}`, item:{ kind:"page", pg }, icon:pg.Icon || LayoutGrid, tone:T.info || T.blueBright,
          title:pg.label, typeLabel:"page", right:<ArrowUpRight size={13} color={T.dim} style={{ flexShrink:0, marginTop:8 }} /> }))}

        {!term && (
          <div style={{ margin:`${SP.md}px ${isCompact ? SP.md : SP.lg}px 0`, padding:`${SP.sm}px ${SP.md}px`, borderRadius:R.md,
            display:"flex", gap:SP.sm, alignItems:"flex-start", background:`${a.indigo}${T.mode === "light" ? "0D" : "14"}`,
            border:`1px dashed ${a.indigo}55`, fontSize:12.5, lineHeight:1.55, color:T.textSoft }}>
            <Sparkles size={14} color={a.indigoInk} style={{ flexShrink:0, marginTop:2 }} aria-hidden="true" />
            <span>Type three letters or more and Claude also looks through documents, site photos, PDDs and past projects
              you can open, and says why each one matched.</span>
          </div>)}

        {aiActive && (
          <>
            <Head extra={!ai.no && <AiBadge T={T} label={modelLabel(ai.model)} live={ai.state === "loading"} />}>Found in documents, photos and records</Head>
            {ai.state === "loading" && (
              <div style={{ padding:`4px ${isCompact ? SP.md : SP.lg}px` }}>
                <AiThinking T={T} label="Searching documents and photos" startedAt={ai.at || Date.now()} compact lines={2} data-ss-thinking="" />
              </div>)}
            {ai.q === term && !ai.error && <ClaudeAway T={T} compact busy={ai.busy} style={{ margin:`4px ${isCompact ? SP.md : SP.lg}px ${SP.sm}px` }}
              no={ai.no && ai.results.length ? { ...ai.no, reason:`${ai.no.reason} Claude has not sorted the results below.` } : ai.no}
              onRetry={() => { inputRef.current?.focus(); runAi(term, true); }} onGemini={() => { inputRef.current?.focus(); runAi(term, true, true); }} />}
            {ai.error && ai.q === term && (
              <div role="alert" style={{ margin:`4px ${isCompact ? SP.md : SP.lg}px`, padding:`${SP.sm}px ${SP.md}px`, borderRadius:R.md,
                display:"flex", alignItems:"center", gap:SP.sm, flexWrap:"wrap", background:`${T.warning}12`, border:`1px solid ${T.warning}40` }}
                data-ss-error="">
                <span style={{ flex:1, minWidth:180, fontSize:12.5, color:T.textSoft }}>{ai.error} The instant results above still work.</span>
                <button type="button" onClick={() => { inputRef.current?.focus(); runAi(term, true); }} className="pmo-focusable pmo-btn"
                  style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"5px 11px", borderRadius:R.sm, cursor:"pointer",
                    background:"transparent", border:`1px solid ${T.borderStrong || T.border}`, color:goldText(T), fontWeight:600, fontSize:12.5 }}>
                  <RotateCcw size={12} /> Try again</button>
              </div>)}
            {ai.state === "done" && ai.q === term && aiResults.length === 0 && (
              <div style={{ padding:`0 ${isCompact ? SP.md : SP.lg}px` }}>
                <AiEmpty T={T} compact title={nothingLocal ? "Nothing matches that" : "Nothing more in documents or photos"}
                  message={nothingLocal ? "Try a project ID, a campus, or fewer words." : "The projects and pages above are everything that matched."} />
              </div>)}
            {aiResults.map((r, j) => {
              const ty = TYPES[r.type] || TYPES.document;
              return Row({ k:`a-${r.type}-${r.id || r.project_id}-${j}`, item:{ kind:"ai", r }, icon:ty.icon, tone:ty.tone(T),
                title:r.title || ty.label, typeLabel:r.type, snippet:r.snippet, why:r.why,
                meta: ty.label + (r.project_name ? ` · ${r.project_name}` : "") });
            })}
          </>)}

        {nothingLocal && !aiActive && (
          <div style={{ padding:`${SP.lg}px ${SP.lg}px` }}>
            <AiEmpty T={T} compact title="No projects or pages match"
              message="Keep typing: from three letters Claude also searches documents and photos." />
          </div>)}
      </div>

      {!isCompact && (
        <div style={{ display:"flex", alignItems:"center", gap:SP.lg, padding:`${SP.sm}px ${SP.lg}px`, borderTop:`1px solid ${T.border}`,
          background:T.pageAlt, ...TYPE.caption, color:T.muted }}>
          <span>↑ ↓ to move</span><span>Enter to open</span><span>Esc to close</span>
          <span style={{ flex:1 }} />
          {ai.state === "done" && ai.q === term && !ai.no && ai.ms != null && <span style={{ color:T.dim }}>{aiModelLabel(ai.model) || "PMO assistant"} · {(ai.ms / 1000).toFixed(1)} s</span>}
        </div>)}
    </div>
  );

  return createPortal(
    <div onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} data-smart-search-veil=""
      style={{ position:"fixed", inset:0, zIndex:1200,
        background: isCompact ? T.surface : (T.mode === "dark" ? "rgba(3,8,16,0.7)" : "rgba(12,30,51,0.4)"),
        backdropFilter: isCompact ? undefined : "blur(6px)", WebkitBackdropFilter: isCompact ? undefined : "blur(6px)",
        display:"flex", alignItems: isCompact ? "stretch" : "flex-start", justifyContent:"center",
        padding: isCompact ? 0 : "10vh 16px 16px", animation:"pmoFade .16s ease" }}>
      {panel}
    </div>,
    document.body,
  );
}
