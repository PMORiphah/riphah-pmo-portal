import { useState, useEffect, useCallback, useRef, useMemo, lazy, Suspense } from "react";
import { Camera, Play, Download, X, ChevronLeft, ChevronRight, ArrowUpRight, ImageOff, ArrowUpDown, Filter, SlidersHorizontal, MapPin, CalendarDays, User, Film } from "lucide-react";
import { TYPE, SP, R, BRAND } from "./theme.js";
import { Select, useViewport } from "./ui.jsx";
import { storageUrl } from "./storageUrl.js";
import { fileLink } from "./fileLinks.js";
import { PageHero, goldText } from "./ds.jsx";
import { brandSerif } from "./brandSerif.js";
import { useEscape } from "./useEscape.js";
import { niceCaption } from "./SiteVisitGallery.jsx";
import { AI_ON } from "./aiFlags.js";
// Super AI (preview only): AI captions and tag filters from media_readings; absent from production.
const aiMod = () => import("./ai/ProjectAi.jsx");
const AiGalleryTags = AI_ON ? lazy(() => aiMod().then(m => ({ default: m.GalleryAiTags }))) : null;
const AiMediaCaption = AI_ON ? lazy(() => aiMod().then(m => ({ default: m.MediaAiCaption }))) : null;

// Wave 2: hover zoom on tiles, shimmer skeletons, lightbox crossfade (transform/opacity only).
// Wave 3: masonry columns, feature tile for the latest visit, month groups, chip filters, a full lightbox.
const GAL_CSS = `
@keyframes galShimmer { from { transform:translateX(-100%); } to { transform:translateX(100%); } }
@keyframes galFade { from { opacity:0; } to { opacity:1; } }
@keyframes galIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:none; } }
@keyframes galLbIn { from { opacity:0; transform:scale(.985); } to { opacity:1; transform:none; } }
@keyframes galGlow { 0%,100% { opacity:.55; } 50% { opacity:1; } }
.gal-tile .gal-media { transition: transform .6s cubic-bezier(.2,.7,.2,1), opacity .4s ease; }
.gal-tile:hover .gal-media, .gal-tile:focus-visible .gal-media { transform: scale(1.04); }
.gal-tile { transition: box-shadow .25s ease, border-color .25s ease, transform .25s ease; }
.gal-tile:hover { transform: translateY(-2px); }
.gal-tile .gal-open { opacity:0; transform:translateY(4px); transition: opacity .2s, transform .2s; }
.gal-tile:hover .gal-open, .gal-tile:focus-visible .gal-open { opacity:1; transform:none; }
@media (hover:none) { .gal-tile .gal-open { display:none; } .gal-tile:hover { transform:none; } }
.gal-in { animation: galIn .45s cubic-bezier(.2,.7,.2,1) both; }
.gal-skel { position:relative; overflow:hidden; }
.gal-skel::after { content:""; position:absolute; inset:0; background:linear-gradient(90deg, transparent, rgba(255,255,255,.07), transparent); animation: galShimmer 1.4s ease-in-out infinite; }
.gal-fade { animation: galFade .28s ease both; }
.gal-lb-in { animation: galLbIn .34s cubic-bezier(.2,.7,.2,1) both; }
.gal-glow { animation: galGlow 4.5s ease-in-out infinite; }
.gal-feature .gal-media { transition: transform 1.2s cubic-bezier(.2,.7,.2,1); }
.gal-feature:hover .gal-media { transform: scale(1.025); }
.gal-thumb { transition: opacity .2s, transform .2s, border-color .2s; }
.gal-thumb:hover { opacity:1 !important; transform: translateY(-2px); }
.gal-lbbtn { transition: background .2s, border-color .2s, transform .2s; }
.gal-lbbtn:hover { background: rgba(255,255,255,.16) !important; border-color: rgba(255,255,255,.32) !important; }
.gal-strip::-webkit-scrollbar { display:none; }
@media (prefers-reduced-motion: reduce) {
  .gal-tile, .gal-tile .gal-media, .gal-feature .gal-media { transition:none; }
  .gal-tile:hover, .gal-tile:hover .gal-media, .gal-feature:hover .gal-media { transform:none; }
  .gal-skel::after, .gal-fade, .gal-in, .gal-lb-in, .gal-glow { animation:none; }
}
`;

/* ═══════════════════════════════════════════════════════════════════════════
   PHOTO WALL

   Every site-visit photo and video across the whole CAPEX portfolio, in one
   place. The newest visit leads as a wide feature tile; the rest sit in a
   masonry of their own shapes (portrait photos stay portrait), grouped by
   month while the wall is in date order.

   Visible to every role identically, including Project Managers — who are
   scoped to their own assigned projects everywhere else in the portal. That
   required two new, narrow RLS policies (kind='site_visit' only; document
   access for PMs is completely unchanged) rather than loosening anything
   that already existed.
   ═══════════════════════════════════════════════════════════════════════════ */

const isVideo = (m) => /^video\//.test(m?.mime_type || "") || /\.(mp4|mov|webm|m4v)$/i.test(m?.file_name || "");
// Signed links are built by storageUrl() (./storageUrl.js), the one place that adds /storage/v1.
// Storage paths are "<uuid>/<uuid>-filename.ext" — encoding the whole string
// with encodeURIComponent would also escape the "/" itself and break the
// path. Each segment has to be encoded independently, then rejoined.
const encodeStoragePath = (path) => path.split("/").map(encodeURIComponent).join("/");
// A video tile shows a still frame half a second in (the first frame is often black).
const stillOf = (url) => url ? `${url}#t=0.5` : url;

function relTime(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  const d = Math.floor(s / 86400);
  return d === 1 ? "yesterday" : d < 30 ? `${d}d ago` : new Date(iso).toLocaleDateString("en-GB", { day:"numeric", month:"short" }).replace(/\bSept\b/, "Sep");
}
// Dates in Pakistan time, like the rest of the portal.
const pkt = (iso) => new Date(new Date(iso).getTime() + 5 * 3600e3);
const dayKey = (iso) => iso ? pkt(iso).toISOString().slice(0, 10) : "";
const monthKey = (iso) => iso ? pkt(iso).toISOString().slice(0, 7) : "";
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const MONTHS_LONG = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const monthLabel = (key, long) => { if (!key) return ""; const [y, m] = key.split("-"); return `${(long ? MONTHS_LONG : MONTHS)[+m - 1]} ${y}`; };
const fullDate = (iso) => {
  if (!iso) return "";
  const d = pkt(iso); const h = d.getUTCHours(), mi = d.getUTCMinutes();
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${((h + 11) % 12) + 1}:${String(mi).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};
const codeOf = (p) => (p?.code && p.code !== "-") ? p.code : null;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// Primary filters are pill chips built on the portal's own Select (the Simulation picks
// the campus through its listbox, so it must stay this control). Options hide entirely
// once there's only one (or zero) real values: a filter that can't narrow anything is clutter.
function ChipSelect({ T, value, onChange, label, options, hook, labelOf, maxW = 230 }) {
  if (!options || options.length < 2) return null;
  const on = !!value;
  return (
    <Select T={T} size="sm" value={value} active={on} onChange={(e) => onChange(e.target.value)} data-tour={hook}
      style={{ borderRadius: R.pill, padding: "6px 12px", maxWidth: maxW,
        background: on ? `${T.gold}1f` : T.inputBg, color: on ? goldText(T) : T.textSoft }}>
      <option value="">{label}</option>
      {options.map(o => <option key={o} value={o}>{labelOf ? labelOf(o) : o}</option>)}
    </Select>
  );
}

// Masonry: a CSS grid of 4 px rows; each tile spans the rows of its own picture's shape, and
// dense placement puts it in the shortest column (left to right, top to bottom reads newest first).
// Tiles never change parent, so a picture learning its shape never remounts (or reloads) a tile.
const ROW = 4;
function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    setW(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}
const clampRatio = (r) => Math.min(1.6, Math.max(0.78, r || 1));

export function PhotoWallPage({ T, session, supa, onSelectProject }) {
  const [items, setItems] = useState(null);
  const [err, setErr] = useState(null);
  const [urls, setUrls] = useState({});
  const [ratios, setRatios] = useState({});
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const [sortBy, setSortBy] = useState("recent");
  const [fFiscalYear, setFFiscalYear] = useState("");
  const [fOrg, setFOrg]               = useState("");
  const [fSegment, setFSegment]       = useState("");
  const [fPriority, setFPriority]     = useState("");
  const [fCampus, setFCampus]         = useState("");
  const [fCostCentre, setFCostCentre] = useState("");
  const [fProject, setFProject]       = useState("");
  const [fMonth, setFMonth]           = useState("");
  const [moreOpen, setMoreOpen]       = useState(false);
  const urlsRef = useRef({});
  // Super AI: what the assistant read in each photo (attachment id → reading) and the tag filter. Not for PMs.
  const aiWall = AI_ON && session?.role !== "project_manager";
  const [aiMap, setAiMap] = useState(null);
  const [fTag, setFTag] = useState("");
  useEffect(() => {
    if (!aiWall || window.__PMO_SIM__) return;
    let on = true;
    aiMod().then(m => m.loadMediaReadings(supa, session)).then(map => { if (on) setAiMap(map); }).catch(() => {});
    return () => { on = false; };
  }, [aiWall]);   // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    try {
      // Note on two easily-swapped fields, confirmed earlier this session:
      // the portal's "Organization" column (Riphah / Trust) reads from
      // segment_id, and its "Segment" column (Healthcare / Academics /
      // Management) reads from sector_id — the DB names are the reverse of
      // the UI labels. sectors(name) below is genuinely "Segment", and
      // segments(name) is genuinely "Organization".
      const rows = await supa(
        "/rest/v1/project_attachments?kind=eq.site_visit&select=id,project_id,file_name,file_path,mime_type,uploaded_at,uploaded_by_name," +
        "projects(name,code,campus,fiscal_year,strategic_priority,sectors(name),segments(name),cost_centers(name))" +
        "&order=uploaded_at.desc&limit=200",
        {}, session.access_token);
      if (Array.isArray(rows)) {
        setItems(rows.filter(r => r.projects));
      }
    } catch (e) { setErr(e.message); }
  }, [supa, session]);

  useEffect(() => { load(); }, [load]);

  // Signed URLs, fetched for what's visible plus a little ahead — this list
  // is small today (single digits) but shouldn't become a stampede of
  // requests once site visits are documented more widely.
  const getUrl = useCallback(async (item) => {
    if (urlsRef.current[item.id]) return urlsRef.current[item.id];
    try {
      // Cloudflare R2 first (no Supabase bandwidth, see fileLinks.js); Supabase as before when it has no link.
      const r2 = await fileLink("project-attachments", item.file_path, session.access_token);
      if (r2) {
        urlsRef.current[item.id] = r2;
        setUrls(u => ({ ...u, [item.id]: r2 }));
        return r2;
      }
      const res = await supa(
        `/storage/v1/object/sign/project-attachments/${encodeStoragePath(item.file_path)}`,
        { method: "POST", body: JSON.stringify({ expiresIn: 3600 }) }, session.access_token);
      if (!res?.signedURL) return null;
      // Supabase's signedURL is relative ("/object/sign/…") — omitting the
      // /storage/v1 prefix here previously caused live 404s across this
      // portal until it was traced and fixed; matching that exact fix here.
      const full = storageUrl(res.signedURL);
      urlsRef.current[item.id] = full;
      setUrls(u => ({ ...u, [item.id]: full }));
      return full;
    } catch (_) { return null; }
  }, [supa, session]);

  // A picture's own shape, learnt when it loads (no extra request): it sizes its masonry tile.
  const noteRatio = useCallback((id, w, h) => {
    if (!w || !h) return;
    const r = w / h;
    setRatios(m => (m[id] && Math.abs(m[id] - r) < 0.01) ? m : { ...m, [id]: r });
  }, []);

  // Every filter is populated from what's actually in the data, not a
  // hardcoded list — so a filter never offers a value that would return
  // zero results, and it needs nothing updated when new campuses or cost
  // centres get added elsewhere in the portal.
  const FILTER_FIELDS = {
    fFiscalYear: (i) => i.projects?.fiscal_year,
    fOrg:        (i) => i.projects?.segments?.name,
    fSegment:    (i) => i.projects?.sectors?.name,
    fPriority:   (i) => i.projects?.strategic_priority,
    fCampus:     (i) => i.projects?.campus,
    fCostCentre: (i) => i.projects?.cost_centers?.name,
    fProject:    (i) => i.projects?.name,
    fMonth:      (i) => monthKey(i.uploaded_at),
  };
  const filterState = { fFiscalYear, fOrg, fSegment, fPriority, fCampus, fCostCentre, fProject, fMonth };
  const setFilter = { fFiscalYear: setFFiscalYear, fOrg: setFOrg, fSegment: setFSegment,
    fPriority: setFPriority, fCampus: setFCampus, fCostCentre: setFCostCentre, fProject: setFProject, fMonth: setFMonth };

  const filterOptions = useMemo(() => {
    if (!items) return {};
    const out = {};
    for (const key of Object.keys(FILTER_FIELDS)) {
      const vals = new Set(items.map(i => FILTER_FIELDS[key](i)).filter(Boolean));
      out[key] = [...vals].sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }));
    }
    if (out.fMonth) out.fMonth.reverse(); // newest month first
    return out;
  }, [items]);

  const activeFilterCount = Object.values(filterState).filter(Boolean).length + (fTag ? 1 : 0);
  const moreKeys = ["fFiscalYear", "fOrg", "fSegment", "fPriority", "fCostCentre"];
  const moreActive = moreKeys.filter(k => filterState[k]).length;
  const moreAvailable = moreKeys.some(k => (filterOptions[k] || []).length >= 2);
  const clearAllFilters = () => { Object.values(setFilter).forEach(fn => fn("")); setFTag(""); };

  const filteredItems = useMemo(() => {
    if (!items) return items;
    return items.filter(item =>
      Object.entries(filterState).every(([key, val]) =>
        !val || FILTER_FIELDS[key](item) === val)
      && (!fTag || !!aiMap?.get(item.id)?.tags?.includes(fTag)));
  }, [items, fFiscalYear, fOrg, fSegment, fPriority, fCampus, fCostCentre, fProject, fMonth, fTag, aiMap]);
  // AI tags across the wall, most common first.
  const aiTags = useMemo(() => {
    if (!aiMap || !items) return [];
    const n = new Map();
    for (const it of items) for (const t of (aiMap.get(it.id)?.tags || [])) n.set(t, (n.get(t) || 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [aiMap, items]);

  // Every option beyond "recent" sorts by a field on the joined project, not
  // the attachment itself — nulls (a project with no strategic_priority or
  // cost centre set, say) sort to the end rather than scattering randomly
  // through the middle. Declared here, before first use below — an earlier
  // version of this file referenced sortedItems from an effect declared
  // above this point, the same temporal-dead-zone mistake documented
  // elsewhere in this codebase's App.jsx.
  const SORTERS = {
    recent:      null, // already the fetch order
    fiscal_year: (p) => p.fiscal_year,
    org:         (p) => p.segments?.name,          // "Organization" in the UI == segment_id
    segment:     (p) => p.sectors?.name,            // "Segment" in the UI == sector_id
    priority:    (p) => p.strategic_priority,
    campus:      (p) => p.campus,
    cost_centre: (p) => p.cost_centers?.name,
    project_name:(p) => p.name,
    project_id:  (p) => (p.code && p.code !== "-") ? p.code : null,
  };

  const sortedItems = useMemo(() => {
    if (!filteredItems) return filteredItems;
    const getter = SORTERS[sortBy];
    if (!getter) return filteredItems; // "recent" — keep fetch order
    return [...filteredItems].sort((a, b) => {
      const va = getter(a.projects), vb = getter(b.projects);
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      return String(va).localeCompare(String(vb), undefined, { numeric: true });
    });
  }, [filteredItems, sortBy]);

  useEffect(() => {
    if (!sortedItems) return;
    sortedItems.slice(0, 40).forEach(getUrl);
  }, [sortedItems, getUrl]);

  const vpw = useViewport();
  const compact = vpw.isCompact;
  const phone = vpw.isMobile;
  const pad = compact ? SP.md : SP.xl;
  const heroFacts = useMemo(() => {
    const list = items || [];
    return { projects: new Set(list.map(x => x.project_id)).size, campuses: new Set(list.map(x => x.projects?.campus).filter(Boolean)).size,
      videos: list.filter(isVideo).length, latest: list[0] || null };
  }, [items]);

  // The latest site visit leads the wall (date order only): the newest item, and how many
  // photos and videos that project's visit that day holds.
  const feature = useMemo(() => {
    if (sortBy !== "recent" || !sortedItems || sortedItems.length < 3) return null;
    const lead = sortedItems[0];
    const day = dayKey(lead.uploaded_at);
    const visit = sortedItems.filter(x => x.project_id === lead.project_id && dayKey(x.uploaded_at) === day);
    return { item: lead, count: visit.length, videos: visit.filter(isVideo).length };
  }, [sortedItems, sortBy]);

  // Month groups while in date order; one group otherwise. Each entry keeps its index in sortedItems
  // so the lightbox opens on the right picture.
  const groups = useMemo(() => {
    if (!sortedItems) return [];
    const rest = sortedItems.map((item, i) => ({ item, i })).filter(x => !(feature && x.i === 0));
    if (sortBy !== "recent") return [{ key: "all", entries: rest }];
    const out = [];
    for (const x of rest) {
      const k = monthKey(x.item.uploaded_at);
      if (!out.length || out[out.length - 1].key !== k) out.push({ key: k, entries: [] });
      out[out.length - 1].entries.push(x);
    }
    return out;
  }, [sortedItems, feature, sortBy]);

  const [gridRef, gridW] = useWidth();
  const gap = compact ? SP.sm : SP.md;
  const cols = phone ? 2 : Math.max(2, Math.min(5, Math.floor((gridW - 2 * pad + gap) / (240 + gap)) || 3));

  const download = async (item) => {
    const url = await getUrl(item);
    if (!url) return;
    const sep = url.includes("?") ? "&" : "?";
    window.open(`${url}${sep}download=${encodeURIComponent(item.file_name)}`, "_blank");
  };

  const openProject = (pid) => { setLightboxIdx(null); onSelectProject?.(pid); };

  const colW = gridW > 0 ? (gridW - 2 * pad - (cols - 1) * gap) / cols : 0;
  const renderTile = ({ item, i }, n) => {
    const vid = isVideo(item);
    const url = urls[item.id];
    const ratio = phone ? 0.8 : clampRatio(ratios[item.id]);
    const h = colW > 0 ? Math.round(colW / ratio) : 0;
    return (
      <button key={item.id} data-attachment={item.id} data-kind={vid ? "video" : "photo"} className="pmo-focusable gal-tile gal-in"
        onClick={() => setLightboxIdx(i)} aria-label={`${vid ? "Video" : "Photo"}: ${item.projects?.name || "site visit"}, ${fullDate(item.uploaded_at)}`}
        style={{ position: "relative", display: "block", width: "100%", alignSelf: "start", borderRadius: R.md, overflow: "hidden",
          ...(h ? { height: h, gridRowEnd: `span ${Math.ceil((h + gap) / ROW)}` } : { aspectRatio: String(ratio), marginBottom: gap }),
          border: `1px solid ${T.border}`, background: "#05080F", cursor: "pointer", padding: 0, textAlign: "left",
          animationDelay: `${Math.min(n, 12) * 35}ms`, boxShadow: "0 1px 2px rgba(0,0,0,.18)" }}>
        {url ? (
          vid ? (
            <video className="gal-media" src={stillOf(url)} muted playsInline preload="metadata"
              onLoadedMetadata={(e) => noteRatio(item.id, e.currentTarget.videoWidth, e.currentTarget.videoHeight)}
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <img className="gal-media" src={url} alt={item.file_name} loading="lazy"
              onLoad={(e) => noteRatio(item.id, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          )
        ) : (
          <div className="gal-skel" style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center",
            justifyContent: "center", background: T.surfaceRaised }}><ImageOff size={16} color={T.dim} /></div>
        )}
        <span className="gal-open" aria-hidden="true" style={{ position: "absolute", top: 8, left: 8,
          display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 9px", borderRadius: R.pill, background: "rgba(3,7,15,.72)",
          color: "#fff", ...TYPE.caption, fontWeight: 600, backdropFilter: "blur(6px)" }}>Open <ArrowUpRight size={11} /></span>
        {vid && (
          <span aria-hidden="true" style={{ position: "absolute", top: "50%", left: "50%", width: 42, height: 42, marginLeft: -21, marginTop: -30,
            borderRadius: "50%", background: "rgba(3,7,15,.58)", border: "1.5px solid rgba(255,255,255,.75)",
            display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)" }}>
            <Play size={16} color="#fff" fill="#fff" style={{ marginLeft: 2 }} />
          </span>
        )}
        {vid && (
          <span style={{ position: "absolute", top: 8, right: 8, display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 8px",
            borderRadius: R.pill, background: "rgba(3,7,15,.72)", color: "#fff", ...TYPE.caption, fontSize: 10.5, fontWeight: 700 }}>
            <Film size={10} /> Video
          </span>
        )}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "26px 10px 9px",
          background: "linear-gradient(0deg, rgba(3,7,15,.9), rgba(3,7,15,.35) 60%, transparent)" }}>
          <div style={{ ...TYPE.caption, color: "#fff", fontWeight: 600, overflow: "hidden",
            textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.projects?.name}</div>
          <div style={{ ...TYPE.caption, color: "rgba(255,255,255,.7)", fontSize: 10.5, marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {item.projects?.campus} · {relTime(item.uploaded_at)}
          </div>
        </div>
      </button>
    );
  };

  // Each picture's own shape (phones: even 4:5 tiles, two columns).
  const masonry = (entries) => (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))`, columnGap: gap, rowGap: 0,
      gridAutoRows: ROW, gridAutoFlow: "row dense", marginBottom: -gap }}>
      {entries.map((e, n) => renderTile(e, n))}
    </div>
  );

  const fItem = feature?.item;
  const fUrl = fItem ? urls[fItem.id] : null;

  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "auto" }} className="pmo-scroll">
      <style>{GAL_CSS}</style>
      {/* Wave 2: the page title lives in the top bar; the hero states what the wall holds. */}
      <div style={{ padding: `${compact ? SP.md : SP.lg}px ${pad}px 0` }}>
        <PageHero T={T} data-gallery-hero kicker="Gallery · site visits" icon={Camera}
          title={items === null ? "Loading the site visits…" : items.length === 0 ? "No site visits documented yet"
            : `${items.length} photo${items.length === 1 ? "" : "s"} and video${items.length === 1 ? "" : "s"} from ${heroFacts.projects} project${heroFacts.projects === 1 ? "" : "s"}`}
          sub={<>
            <span data-tour="gallery-count">
              {items === null ? "Loading…" : activeFilterCount > 0
                ? `${sortedItems.length} of ${items.length} photos and videos`
                : `${items.length} photo${items.length === 1 ? "" : "s"} and video${items.length===1?"":"s"} across the portfolio`}
            </span>
            {heroFacts.campuses > 0 && ` · ${heroFacts.campuses} campus${heroFacts.campuses === 1 ? "" : "es"}`}
            {heroFacts.videos > 0 && ` · ${heroFacts.videos} video${heroFacts.videos === 1 ? "" : "s"}`}
            {heroFacts.latest && ` · latest: ${heroFacts.latest.projects?.name || "a project"}, ${relTime(heroFacts.latest.uploaded_at)}`}
          </>} />
      </div>
      {items !== null && items.length > 1 && (
        <div data-gallery-filters style={{ padding: `${SP.md}px ${pad}px ${SP.sm}px`, display: "flex", flexWrap: "wrap",
          alignItems: "center", gap: SP.sm }}>
          <Filter size={13} color={T.dim} aria-hidden="true" />
          <ChipSelect T={T} value={fCampus} onChange={setFCampus} label="All campuses" options={filterOptions.fCampus} hook="gallery-campus" maxW={phone ? 170 : 200} />
          <ChipSelect T={T} value={fProject} onChange={setFProject} label="All projects" options={filterOptions.fProject} maxW={phone ? 170 : 260} />
          <ChipSelect T={T} value={fMonth} onChange={setFMonth} label="All months" options={filterOptions.fMonth} labelOf={(k) => monthLabel(k)} maxW={170} />
          {moreAvailable && (
            <button type="button" className="pmo-focusable pmo-btn" onClick={() => setMoreOpen(o => !o)} aria-expanded={moreOpen || moreActive > 0}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: R.pill, cursor: "pointer",
                background: moreActive ? `${T.gold}1f` : "transparent", border: `1px dashed ${moreActive ? `${T.gold}88` : T.borderStrong}`,
                color: moreActive ? goldText(T) : T.textSoft, ...TYPE.caption, fontSize: 11.5, fontWeight: 600 }}>
              <SlidersHorizontal size={12} /> More filters{moreActive ? ` · ${moreActive}` : ""}
            </button>
          )}
          {activeFilterCount > 0 && (
            <button type="button" className="pmo-focusable pmo-btn" onClick={clearAllFilters}
              style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 10px",
                background: "transparent", border: "none", color: T.textOf(T.blueBright),
                ...TYPE.caption, fontWeight: 600, cursor: "pointer" }}>
              <X size={11} /> Clear {activeFilterCount} filter{activeFilterCount === 1 ? "" : "s"}
            </button>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
            <ArrowUpDown size={13} color={T.dim} aria-hidden="true" />
            <Select T={T} size="sm" value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort by">
              <option value="recent">Most recent</option>
              <option value="fiscal_year">Fiscal Year</option>
              <option value="org">Organization</option>
              <option value="segment">Segment</option>
              <option value="priority">Strategic Priority</option>
              <option value="campus">Campus</option>
              <option value="cost_centre">Cost Centre</option>
              <option value="project_name">Project Name</option>
              <option value="project_id">Project ID</option>
            </Select>
          </div>
          {(moreOpen || moreActive > 0) && moreAvailable && (
            <div style={{ flexBasis: "100%", display: "flex", flexWrap: "wrap", alignItems: "center", gap: SP.sm, paddingLeft: phone ? 0 : 21 }}>
              <ChipSelect T={T} value={fFiscalYear} onChange={setFFiscalYear} label="All fiscal years" options={filterOptions.fFiscalYear} />
              <ChipSelect T={T} value={fOrg}        onChange={setFOrg}        label="All organizations" options={filterOptions.fOrg} />
              <ChipSelect T={T} value={fSegment}    onChange={setFSegment}    label="All segments" options={filterOptions.fSegment} />
              <ChipSelect T={T} value={fPriority}   onChange={setFPriority}   label="All priorities" options={filterOptions.fPriority} />
              <ChipSelect T={T} value={fCostCentre} onChange={setFCostCentre} label="All cost centres" options={filterOptions.fCostCentre} maxW={phone ? 170 : 260} />
            </div>
          )}
          {aiWall && aiTags.length > 0 && (
            <Suspense fallback={null}><AiGalleryTags T={T} tags={aiTags} value={fTag} onChange={setFTag} max={phone ? 8 : 14} /></Suspense>
          )}
        </div>
      )}

      {err && <div style={{ padding: `0 ${SP.xl}px`, ...TYPE.bodySm, color: T.textOf(T.danger) }}>{err}</div>}

      {items !== null && items.length === 0 && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", padding: SP.xxl, color: T.muted, gap: 10, textAlign: "center" }}>
          <div style={{ width: 56, height: 56, borderRadius: R.lg, display: "flex", alignItems: "center", justifyContent: "center",
            background: `${T.gold}14`, border: `1px solid ${T.gold}40` }}><Camera size={24} color={goldText(T)} /></div>
          <div style={{ fontFamily: brandSerif(), fontSize: 18, fontWeight: 600, color: T.text }}>The wall fills itself as visits are uploaded</div>
          <div style={{ ...TYPE.caption, color: T.dim, maxWidth: 360 }}>Photos and video uploaded to any project's Site Visit tab will appear here.</div>
        </div>
      )}

      {items !== null && items.length > 0 && sortedItems.length === 0 && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", padding: SP.xxl, color: T.muted, gap: 10 }}>
          <Filter size={22} color={T.dim} />
          <div style={{ ...TYPE.bodySm }}>Nothing matches these filters.</div>
          <button className="pmo-focusable pmo-btn" onClick={clearAllFilters}
            style={{ ...TYPE.caption, color: T.textOf(T.blueBright), background: "none", border: "none", cursor: "pointer" }}>
            Clear all filters
          </button>
        </div>
      )}

      <div data-tour="gallery-grid" ref={gridRef} style={{ padding: `${SP.sm}px ${pad}px ${SP.xxl}px`, display: "flex", flexDirection: "column", gap: compact ? SP.md : SP.lg }}>
        {sortedItems === null ? (
          <>
            <div className="gal-skel" style={{ aspectRatio: phone ? "4/3" : "21/8", borderRadius: R.lg, background: T.surfaceRaised }} />
            <div style={{ display: "grid", gap, gridTemplateColumns: `repeat(${phone ? 2 : 4}, minmax(0,1fr))` }}>
              {Array.from({ length: phone ? 4 : 8 }).map((_, i) => (
                <div key={i} className="gal-skel" style={{ aspectRatio: phone ? "4/5" : i % 3 === 1 ? "4/5" : "4/3", borderRadius: R.md, background: T.surfaceRaised }} />
              ))}
            </div>
          </>
        ) : (
          <>
            {fItem && (
              <div data-attachment={fItem.id} data-kind={isVideo(fItem) ? "video" : "photo"} data-gallery-feature className="gal-feature gal-in"
                style={{ position: "relative", borderRadius: R.lg, overflow: "hidden", aspectRatio: phone ? "4/3" : compact ? "16/8" : "21/8",
                  maxHeight: phone ? undefined : 400, minHeight: phone ? undefined : 260, background: "#05080F",
                  border: `1px solid ${T.gold}66`, boxShadow: `0 18px 40px -22px rgba(0,0,0,.55), 0 0 0 1px ${T.gold}14` }}>
                {fUrl ? (isVideo(fItem)
                  ? <video className="gal-media" src={stillOf(fUrl)} muted playsInline preload="metadata"
                      onLoadedMetadata={(e) => noteRatio(fItem.id, e.currentTarget.videoWidth, e.currentTarget.videoHeight)}
                      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                  : <img className="gal-media" src={fUrl} alt={fItem.file_name}
                      onLoad={(e) => noteRatio(fItem.id, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
                      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 40%" }} />)
                  : <div className="gal-skel" style={{ position: "absolute", inset: 0, background: T.surfaceRaised }} />}
                {/* The whole picture opens the lightbox; the project button sits above it. */}
                <button type="button" className="pmo-focusable" onClick={() => setLightboxIdx(0)}
                  aria-label={`Open the latest site visit: ${fItem.projects?.name || "project"}`}
                  style={{ position: "absolute", inset: 0, background: "transparent", border: "none", padding: 0, cursor: "zoom-in" }} />
                <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none",
                  background: phone ? "linear-gradient(0deg, rgba(3,7,15,.92) 0%, rgba(3,7,15,.5) 45%, transparent 75%)"
                    : "linear-gradient(90deg, rgba(3,7,15,.88) 0%, rgba(3,7,15,.55) 38%, transparent 68%), linear-gradient(0deg, rgba(3,7,15,.55), transparent 45%)" }} />
                <div style={{ position: "absolute", left: phone ? 14 : 28, right: phone ? 14 : "42%", bottom: phone ? 14 : 26, display: "flex", flexDirection: "column", gap: phone ? 6 : 9, pointerEvents: "none" }}>
                  <span style={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: R.pill,
                    background: BRAND.gold, color: BRAND.navyDeep, ...TYPE.caption, fontWeight: 800, letterSpacing: ".06em", textTransform: "uppercase", fontSize: 10 }}>
                    <span className="gal-glow" style={{ width: 6, height: 6, borderRadius: "50%", background: BRAND.navyDeep }} /> Latest visit
                  </span>
                  <div style={{ fontFamily: brandSerif(), fontSize: phone ? 20 : 30, fontWeight: 600, lineHeight: 1.15, color: "#fff",
                    textShadow: "0 2px 18px rgba(0,0,0,.45)", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {fItem.projects?.name}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: phone ? "4px 10px" : "4px 14px", ...TYPE.caption, color: "rgba(255,255,255,.78)" }}>
                    {fItem.projects?.campus && <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><MapPin size={11} color={BRAND.gold} />{fItem.projects.campus}</span>}
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><CalendarDays size={11} color={BRAND.gold} />{fullDate(fItem.uploaded_at).split(",")[0]}</span>
                    {fItem.uploaded_by_name && !phone && <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><User size={11} color={BRAND.gold} />{fItem.uploaded_by_name}</span>}
                    {codeOf(fItem.projects) && !phone && <span style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 10.5, color: "rgba(255,255,255,.6)" }}>{codeOf(fItem.projects)}</span>}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: phone ? 2 : 4, pointerEvents: "auto" }}>
                    <span style={{ ...TYPE.caption, color: "#fff", fontWeight: 600 }}>
                      {feature.videos === 0 ? plural(feature.count, "photo") : feature.videos === feature.count ? plural(feature.count, "video")
                        : `${feature.count} photos and videos`} from this visit
                    </span>
                    <button type="button" className="pmo-focusable gal-lbbtn" onClick={() => openProject(fItem.project_id)}
                      style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 12px", borderRadius: R.pill, cursor: "pointer",
                        background: "rgba(255,255,255,.1)", border: "1px solid rgba(255,255,255,.26)", color: "#fff", ...TYPE.caption, fontWeight: 600,
                        backdropFilter: "blur(6px)" }}>
                      Open project <ArrowUpRight size={11} />
                    </button>
                  </div>
                </div>
                {isVideo(fItem) && (
                  <span aria-hidden="true" style={{ position: "absolute", top: "50%", left: phone ? "50%" : "70%", width: 64, height: 64, marginLeft: -32, marginTop: -32,
                    borderRadius: "50%", background: "rgba(3,7,15,.5)", border: "2px solid rgba(255,255,255,.8)", pointerEvents: "none",
                    display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)" }}>
                    <Play size={24} color="#fff" fill="#fff" style={{ marginLeft: 3 }} />
                  </span>
                )}
              </div>
            )}
            {groups.map(g => g.entries.length > 0 && (
              <section key={g.key} data-gallery-month={g.key === "all" ? undefined : g.key} style={{ display: "flex", flexDirection: "column", gap }}>
                {g.key !== "all" && (
                  <div style={{ position: "sticky", top: 0, zIndex: 3, alignSelf: "flex-start", display: "inline-flex", alignItems: "baseline", gap: 10,
                    padding: "6px 14px 6px 12px", borderRadius: R.pill, background: T.surfaceFloat, border: `1px solid ${T.border}`,
                    backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", boxShadow: "0 6px 16px -10px rgba(0,0,0,.4)" }}>
                    <span style={{ width: 3, height: 14, alignSelf: "center", borderRadius: 2, background: T.gold }} />
                    <span style={{ fontFamily: brandSerif(), fontSize: 16, fontWeight: 600, color: T.text }}>{monthLabel(g.key, true)}</span>
                    <span style={{ ...TYPE.caption, color: T.muted }}>
                      {(() => {
                        // The feature tile above belongs to its month too, so the month counts add up to the total.
                        const withF = fItem && g.key !== "all" && monthKey(fItem.uploaded_at) === g.key;
                        const all = withF ? [fItem, ...g.entries.map(e => e.item)] : g.entries.map(e => e.item);
                        return `${plural(all.length, "item")} · ${plural(new Set(all.map(x => x.project_id)).size, "project")}${withF ? ", latest shown above" : ""}`;
                      })()}
                    </span>
                  </div>
                )}
                {masonry(g.entries)}
              </section>
            ))}
          </>
        )}
      </div>

      {lightboxIdx !== null && sortedItems && sortedItems[lightboxIdx] && (
        <Lightbox T={T} items={sortedItems} idx={lightboxIdx} urls={urls} getUrl={getUrl}
          onClose={() => setLightboxIdx(null)}
          onNav={(d) => setLightboxIdx(i => (i + d + sortedItems.length) % sortedItems.length)}
          onDownload={download}
          onViewProject={openProject}
          aiReading={aiWall ? aiMap?.get(sortedItems[lightboxIdx].id) : null} session={session} supa={supa} />
      )}
    </div>
  );
}

function Lightbox({ T, items, idx, urls, getUrl, onClose, onNav, onDownload, onViewProject, aiReading, session, supa }) {
  const vp = useViewport();
  const side = !vp.isCompact;   // desktop: caption panel on the right; phones/tablets: below
  const phone = vp.isMobile;
  const swipe = useRef(null);
  const stage = useRef(null);
  const closeBtn = useRef(null);
  const item = items[idx];
  const vid = isVideo(item);
  useEffect(() => { getUrl(item); }, [item, getUrl]);
  // Thumbnail strip (wave 2): links for the neighbours, and keep the current one in view.
  useEffect(() => { for (let d = -6; d <= 6; d++) { const x = items[(idx + d + items.length) % items.length]; if (x) getUrl(x); } }, [idx, items, getUrl]);
  const strip = useRef(null);
  useEffect(() => { strip.current?.querySelector(`[data-thumb="${idx}"]`)?.scrollIntoView?.({ block: "nearest", inline: "center", behavior: "smooth" }); }, [idx]);
  // Escape closes only this window (shared stack); arrows / Home / End move.
  useEscape(onClose);
  const lbRoot = useRef(null);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Tab") {
        // Focus stays inside the window (aria-modal): Tab and Shift+Tab wrap around its controls.
        const root = lbRoot.current; if (!root) return;
        const f = [...root.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"]), video[controls]')]
          .filter(el => el.offsetParent !== null || el === document.activeElement);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1], a = document.activeElement;
        if (!root.contains(a)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
        else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
        return;
      }
      if (e.key === "ArrowRight") { e.preventDefault(); onNav(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); onNav(-1); }
      else if (e.key === "Home") { e.preventDefault(); onNav(-idx); }
      else if (e.key === "End") { e.preventDefault(); onNav(items.length - 1 - idx); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNav, idx, items.length]);
  // Focus moves into the window and returns where it was on close.
  useEffect(() => {
    const prev = document.activeElement;
    closeBtn.current?.focus({ preventScroll: true });
    return () => { try { prev?.focus?.({ preventScroll: true }); } catch (_) { /* gone */ } };
  }, []);

  // Phones: the picture follows the finger, then moves on past 60 px (transform only).
  const onTouchStart = (e) => { swipe.current = { x: e.touches[0]?.clientX ?? null, y: e.touches[0]?.clientY ?? null }; };
  const onTouchMove = (e) => {
    const s = swipe.current; if (!s || s.x == null || items.length < 2) return;
    const dx = (e.touches[0]?.clientX ?? s.x) - s.x, dy = (e.touches[0]?.clientY ?? s.y) - s.y;
    if (Math.abs(dx) > Math.abs(dy) && stage.current) { stage.current.style.transition = "none"; stage.current.style.transform = `translateX(${dx * 0.9}px)`; }
  };
  const onTouchEnd = (e) => {
    const s = swipe.current; swipe.current = null;
    const x1 = e.changedTouches[0]?.clientX;
    if (stage.current) { stage.current.style.transition = "transform .25s cubic-bezier(.2,.7,.2,1)"; stage.current.style.transform = ""; }
    if (s?.x != null && x1 != null && Math.abs(x1 - s.x) > 60 && items.length > 1) onNav(x1 < s.x ? 1 : -1);
  };

  const url = urls[item.id];
  const p = item.projects || {};
  const caption = niceCaption(item.file_name);
  const sameVisit = items.filter(x => x.project_id === item.project_id && dayKey(x.uploaded_at) === dayKey(item.uploaded_at));
  const visitPos = sameVisit.indexOf(item) + 1;

  const media = url ? (vid ? (
    <video key={item.id} className="gal-lb-in" src={url} controls autoPlay playsInline
      style={{ maxWidth: "100%", maxHeight: "100%", width: "100%", height: "100%", objectFit: "contain", borderRadius: R.md, display: "block" }} />
  ) : (
    <img key={item.id} className="gal-lb-in" src={url} alt={caption || item.file_name}
      style={{ maxWidth: "100%", maxHeight: "100%", width: "100%", height: "100%", objectFit: "contain", display: "block",
        filter: "drop-shadow(0 24px 48px rgba(0,0,0,.55))" }} />
  )) : (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span style={{ color: "rgba(255,255,255,.6)", ...TYPE.bodySm }}>Loading…</span>
    </div>
  );

  const facts = [
    p.campus && [MapPin, p.campus],
    [CalendarDays, Date.now() - new Date(item.uploaded_at).getTime() < 30 * 86400e3 ? `${fullDate(item.uploaded_at)} · ${relTime(item.uploaded_at)}` : fullDate(item.uploaded_at)],
    item.uploaded_by_name && [User, `Uploaded by ${item.uploaded_by_name}`],
    [vid ? Film : Camera, sameVisit.length > 1 ? `${vid ? "Video" : "Photo"} ${visitPos} of ${sameVisit.length} from this visit` : (vid ? "Video" : "Photo")],
  ].filter(Boolean);

  const actions = (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <button type="button" className="pmo-focusable pmo-btn" onClick={() => onViewProject(item.project_id)}
        style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: phone ? "8px 14px" : "9px 16px", borderRadius: R.pill, cursor: "pointer",
          background: BRAND.gold, border: "none", color: BRAND.navyDeep, ...TYPE.caption, fontSize: 12.5, fontWeight: 700 }}>
        View Project <ArrowUpRight size={13} />
      </button>
      <button type="button" className="pmo-focusable gal-lbbtn" onClick={() => onDownload(item)}
        style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: phone ? "8px 14px" : "9px 16px", borderRadius: R.pill, cursor: "pointer",
          background: "rgba(255,255,255,.08)", border: "1px solid rgba(255,255,255,.2)", color: "#fff", ...TYPE.caption, fontSize: 12.5, fontWeight: 600 }}>
        <Download size={13} /> Download
      </button>
    </div>
  );

  const thumbs = items.length > 1 && (
    <div ref={strip} data-lightbox-strip className="gal-strip" style={{ display: "flex", gap: 6, overflowX: "auto", justifyContent: "safe center",
      maxWidth: "100%", padding: "4px 2px", scrollbarWidth: "none" }}>
      {items.map((x, i) => (
        <button key={x.id} data-thumb={i} onClick={() => onNav(i - idx)} title={x.projects?.name} aria-label={`Show ${i + 1} of ${items.length}`}
          aria-current={i === idx ? "true" : undefined} className="pmo-focusable gal-thumb"
          style={{ flex: "0 0 auto", width: phone ? 44 : 60, height: phone ? 44 : 60, padding: 0, borderRadius: R.sm, overflow: "hidden", cursor: "pointer",
            border: `2px solid ${i === idx ? BRAND.gold : "rgba(255,255,255,.12)"}`, opacity: i === idx ? 1 : 0.5, background: "#0B1526", position: "relative",
            display: "flex", alignItems: "center", justifyContent: "center", transform: i === idx ? "translateY(-2px)" : undefined,
            boxShadow: i === idx ? `0 6px 18px -6px ${BRAND.gold}99` : "none" }}>
          {urls[x.id] ? (isVideo(x)
            ? <video src={stillOf(urls[x.id])} muted playsInline preload="metadata" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            : <img src={urls[x.id]} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />)
            : <Camera size={13} color="rgba(255,255,255,.35)" />}
          {isVideo(x) && <Play size={10} color="#fff" fill="#fff" style={{ position: "absolute", right: 3, bottom: 3 }} />}
        </button>
      ))}
    </div>
  );

  const arrows = items.length > 1 && (
    <>
      <button className="pmo-focusable gal-lbbtn" onClick={() => onNav(-1)} title="Previous (←)" aria-label="Previous"
        style={navBtnStyle("left", phone)}><ChevronLeft size={phone ? 18 : 22} color="#fff" /></button>
      <button className="pmo-focusable gal-lbbtn" onClick={() => onNav(1)} title="Next (→)" aria-label="Next"
        style={navBtnStyle("right", phone)}><ChevronRight size={phone ? 18 : 22} color="#fff" /></button>
    </>
  );

  return (
    <div ref={lbRoot} data-tour="lightbox" role="dialog" aria-modal="true" aria-label={`Site visit: ${p.name || "photo"}`}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()} style={{
      position: "fixed", inset: 0, zIndex: 1600, background: "#03070F", overflow: "hidden",
      display: "flex", flexDirection: side ? "row" : "column", color: "#fff",
    }}>
      {/* Ambient light: the picture itself, blurred far behind (same link, no extra request). */}
      {url && !vid && <img key={`bg-${item.id}`} src={url} alt="" aria-hidden="true" className="gal-fade"
        style={{ position: "absolute", inset: "-8%", width: "116%", height: "116%", objectFit: "cover", filter: "blur(48px) saturate(1.25)", opacity: 0.32, pointerEvents: "none" }} />}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none",
        background: "radial-gradient(120% 90% at 50% 40%, rgba(3,7,15,.35), rgba(3,7,15,.92) 75%)" }} />

      {/* Stage */}
      <div onMouseDown={(e) => e.target === e.currentTarget && onClose()} style={{ position: "relative", flex: 1, minWidth: 0, minHeight: 0,
        display: "flex", flexDirection: "column", padding: side ? "64px 28px 18px" : "58px 0 8px" }}>
        <div style={{ position: "absolute", top: side ? 18 : 12, left: side ? 24 : 14, right: side ? 24 : 14, display: "flex", alignItems: "center", gap: 10, zIndex: 3 }}>
          <span style={{ ...TYPE.caption, fontWeight: 700, color: "rgba(255,255,255,.85)", padding: "5px 11px", borderRadius: R.pill,
            background: "rgba(8,16,32,.6)", border: "1px solid rgba(255,255,255,.14)", fontVariantNumeric: "tabular-nums", backdropFilter: "blur(8px)" }}>
            {idx + 1} / {items.length}
          </span>
          {!side && <span style={{ ...TYPE.caption, color: "rgba(255,255,255,.6)", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{caption}</span>}
          <span style={{ flex: 1 }} />
          {!side && <button className="pmo-focusable gal-lbbtn" onClick={() => onDownload(item)} title="Download" aria-label="Download" style={chipStyle}><Download size={14} color="#fff" /></button>}
          <button ref={closeBtn} className="pmo-focusable gal-lbbtn" onClick={onClose} title="Close (Esc)" aria-label="Close" style={chipStyle}><X size={15} color="#fff" /></button>
        </div>
        <div onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
          style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: side ? "0 64px" : "0 10px" }}>
          <div ref={stage} style={{ position: "relative", width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", touchAction: "pan-y" }}>
            {media}
          </div>
          {arrows}
        </div>
        {side && thumbs && <div style={{ display: "flex", justifyContent: "center", paddingTop: 14, position: "relative" }}>{thumbs}</div>}
      </div>

      {/* Caption */}
      {side ? (
        <aside style={{ position: "relative", width: 340, flexShrink: 0, padding: "72px 26px 24px", display: "flex", flexDirection: "column", gap: 16,
          background: "linear-gradient(180deg, rgba(14,26,46,.78), rgba(8,16,32,.9))", borderLeft: "1px solid rgba(255,255,255,.08)",
          backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", overflowY: "auto" }}>
          <div key={`cap-${item.id}`} className="gal-fade" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ ...TYPE.caption, fontSize: 10.5, fontWeight: 800, letterSpacing: ".14em", textTransform: "uppercase", color: BRAND.gold }}>Site visit</div>
            <div>
              {codeOf(p) && <div style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 11, color: "rgba(255,255,255,.55)", marginBottom: 4 }}>{codeOf(p)}</div>}
              <div style={{ fontFamily: brandSerif(), fontSize: 23, fontWeight: 600, lineHeight: 1.2 }}>{p.name}</div>
              {caption && <div style={{ ...TYPE.bodySm, color: "rgba(255,255,255,.72)", marginTop: 8 }}>{caption}</div>}
            </div>
            <div style={{ height: 1, background: `linear-gradient(90deg, ${BRAND.gold}88, transparent)` }} />
            {AI_ON && aiReading && <Suspense fallback={null}>
              <AiMediaCaption T={T} session={session} supa={supa} attachmentId={item.id} reading={aiReading} variant="aside" /></Suspense>}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {facts.map(([Icon, text], i) => (
                <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10, ...TYPE.bodySm, color: "rgba(255,255,255,.82)" }}>
                  <span style={{ width: 26, height: 26, flexShrink: 0, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
                    background: `${BRAND.gold}1c`, border: `1px solid ${BRAND.gold}33` }}><Icon size={13} color={BRAND.gold} /></span>
                  <span style={{ paddingTop: 3, minWidth: 0 }}>{text}</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 4 }}>{actions}</div>
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ ...TYPE.caption, color: "rgba(255,255,255,.45)" }}>← → to move · Esc to close</div>
        </aside>
      ) : (
        <div style={{ position: "relative", padding: "6px 14px calc(14px + env(safe-area-inset-bottom, 0px))", display: "flex", flexDirection: "column", gap: 10,
          background: "linear-gradient(0deg, rgba(8,16,32,.95), rgba(8,16,32,.6))", borderTop: "1px solid rgba(255,255,255,.07)" }}>
          {thumbs}
          <div key={`cap-${item.id}`} className="gal-fade" style={{ minWidth: 0 }}>
            <div style={{ fontFamily: brandSerif(), fontSize: 17, fontWeight: 600, lineHeight: 1.25, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
            <div style={{ ...TYPE.caption, color: "rgba(255,255,255,.68)", marginTop: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {[codeOf(p), p.campus, fullDate(item.uploaded_at).split(",")[0], item.uploaded_by_name].filter(Boolean).join(" · ")}
            </div>
            {AI_ON && aiReading && <Suspense fallback={null}><div style={{ marginTop: 6 }}>
              <AiMediaCaption T={T} session={session} supa={supa} attachmentId={item.id} reading={aiReading} variant="lightbox" align="flex-start" /></div></Suspense>}
          </div>
          {actions}
        </div>
      )}
    </div>
  );
}

const chipStyle = {
  width: 34, height: 34, borderRadius: R.pill, cursor: "pointer", flexShrink: 0,
  background: "rgba(8,16,32,.6)", border: "1px solid rgba(255,255,255,.16)",
  display: "flex", alignItems: "center", justifyContent: "center",
  backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
};
// Inside the stage on every size (outside was half off the screen on phones); a swipe moves too.
const navBtnStyle = (side, phone) => ({
  position: "absolute", top: "50%", [side]: phone ? 8 : 10, transform: "translateY(-50%)", zIndex: 2,
  width: phone ? 38 : 46, height: phone ? 38 : 46, borderRadius: "50%", cursor: "pointer",
  background: "rgba(8,16,32,.55)", border: "1px solid rgba(255,255,255,.18)",
  display: "flex", alignItems: "center", justifyContent: "center",
  backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
});
