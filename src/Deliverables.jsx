import { useState, useEffect, useCallback, useMemo } from "react";
import { PackageCheck, Sparkles, Plus, Pencil, Undo2, Check, X, TrendingUp, TrendingDown, FileText, ArrowRightLeft, FileDiff } from "lucide-react";
import { TYPE, SP, R, MOTION, BRAND, DATA } from "./theme.js";
import { Button, CAN_HOVER, EmptyState } from "./ui.jsx";
import { Dialog, GoldButton, fmtM, goldText } from "./ds.jsx";
import { brandSerif } from "./brandSerif.js";
import { canEditPmo } from "./headView.js";
import { ClaudeAway, claudeAway } from "./ai/ClaudeAway.jsx";
import { readOnce, isBeingRead } from "./ai/readOnce.js";
import { aiModelLabel } from "./ai/modelName.js";

/* ═══════════════════════════════════════════════════════════════════════════
   DELIVERABLES (PMO, 6 Oct 2026)

   Only on CAPEX projects with a PMO-approved E-PDD PDD or a charter in their
   Documents (project_has_deliverables in the database). The lines come from the
   linked PDD's cost table with prices, kept in step by the database: when the
   PDD changes (approved at different prices, for instance) the lines update and
   the old price is shown beside the new one. Without a PDD, the charter is read
   once by the assistant into a draft the PMO confirms. Status, date and note are
   the portal's own; the PMO and the project's manager update them. The next
   phase will ask managers for these updates.

   Revised items (PMO, 26 Oct 2026): when procurement buys something else against a
   line, the PMO records it in the revised_* columns. The line itself stays as the
   PDD has it (the PDD sync never writes revised_*), and a "Revised to" column shows
   whenever any line of the project is revised. Only the PMO revises or undoes.
   ═══════════════════════════════════════════════════════════════════════════ */

export const DELIV_STATUS = {
  not_started: { label:"Not started", color:"#8FA3BF" },
  ordered:     { label:"Ordered",     color:BRAND.blueBright },
  delivered:   { label:"Delivered",   color:DATA.warning },
  installed:   { label:"Installed",   color:"#8B7CF6" },
  handed_over: { label:"Handed over", color:DATA.positive },
};
const DONE = new Set(["delivered", "installed", "handed_over"]);
// Done · item · qty · unit cost · total · note · tools; with a revision: Done · item · revised to · qty · …
const GRID = "24px minmax(0,1fr) 90px 100px 110px minmax(160px,260px) 64px";
const REV = DATA.warning;   // amber: revised against the PDD
const money = (n, cur = "PKR") => n == null ? "—" : `${cur === "PKR" ? "" : cur + " "}${Number(n).toLocaleString("en", { maximumFractionDigits: 2 })}`;
const qtyText = (r) => r.qty == null ? "—" : `${Number(r.qty).toLocaleString("en")}${r.unit ? ` ${r.unit}` : ""}`;
const PCR = DATA.warning;   // lines added from a project change request (same amber as the PCR tab)
const fmtDay = (s) => s ? new Date(String(s).slice(0,10) + "T00:00:00").toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" }) : "";
/** The revised figures that were given, as one short text ("2 Nos · unit 500 · total 1,000"). */
const revFigures = (r) => {
  const parts = [];
  if (r.revised_qty != null || r.revised_unit) parts.push(`${Number(r.revised_qty ?? r.qty ?? 0).toLocaleString("en")}${(r.revised_unit || r.unit) ? ` ${r.revised_unit || r.unit}` : ""}`);
  if (r.revised_unit_cost != null) parts.push(`unit ${money(r.revised_unit_cost, r.currency)}`);
  if (r.revised_total != null) parts.push(`total ${money(r.revised_total, r.currency)}`);
  return parts.join(" · ");
};
/* Wave 2: one-time CSS for the delivered tick (ring fill on tick) and hover-only notes. */
let delivCss = false;
function injectDelivCss() {
  if (delivCss || typeof document === "undefined") return;
  delivCss = true;
  const s = document.createElement("style");
  s.setAttribute("data-pmo-deliv", "");
  s.textContent = `
  @keyframes delivPop { 0% { transform:scale(.6); } 55% { transform:scale(1.18); } 100% { transform:scale(1); } }
  @keyframes delivRing { 0% { transform:scale(.7); opacity:.75; } 100% { transform:scale(2.1); opacity:0; } }
  .deliv-pop { animation: delivPop .42s cubic-bezier(.2,.8,.2,1) both; }
  .deliv-ring { position:absolute; inset:0; border-radius:6px; pointer-events:none; animation: delivRing .7s ease-out both; }
  .deliv-row .deliv-note input::placeholder { opacity:0; transition: opacity .15s ease; }
  .deliv-row:hover .deliv-note input::placeholder, .deliv-row:focus-within .deliv-note input::placeholder { opacity:1; }
  @media (hover:none) { .deliv-row .deliv-note input::placeholder { opacity:1; } }
  @media (prefers-reduced-motion: reduce) { .deliv-pop, .deliv-ring { animation:none !important; } .deliv-ring { display:none; } }`;
  document.head.appendChild(s);
}

/** Progress ring (done of total), static svg. */
function DelivRing({ T, done, total, size = 52 }) {
  const r = (size - 6) / 2, c = 2 * Math.PI * r, f = total ? done / total : 0;
  return (
    <span style={{ position:"relative", width:size, height:size, flexShrink:0, display:"inline-flex" }} aria-hidden="true">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform:"rotate(-90deg)" }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={T.mode === "dark" ? "rgba(255,255,255,0.10)" : "rgba(16,42,71,0.10)"} strokeWidth="5" />
        {f > 0 && <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={DATA.positive} strokeWidth="5" strokeLinecap="round"
          strokeDasharray={`${c * f} ${c}`} />}
      </svg>
      <span style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center",
        fontSize:12, fontWeight:700, color:T.text, fontVariantNumeric:"tabular-nums" }}>{Math.round(f * 100)}%</span>
    </span>
  );
}

const revWho = (r) => [r.revised_by_name ? `Revised by ${r.revised_by_name}` : "Revised", r.revised_at ? fmtDay(r.revised_at) : ""].filter(Boolean).join(" · ");

/** Whether a project has the tab. Asks the database, which knows the rule. */
export async function hasDeliverables(supa, session, projectId) {
  try {
    const r = await supa("/rest/v1/rpc/project_has_deliverables", { method:"POST", body: JSON.stringify({ p: projectId }) },
                         session.access_token);
    return r === true;
  } catch { return false; }
}

export function ProjectDeliverables({ T, session, supa, projectId, canUpdate, isCompact }) {
  const seesPmo = session?.role === "pmo";
  const isPMO = canEditPmo(session);   // edit controls (not the Head PMO)
  const [rows, setRows]   = useState(null);
  const [pdds, setPdds]   = useState({});
  const [pcrs, setPcrs]   = useState({});      // pcr_id -> { change_name, pcr_label, pcr_date } for lines added from a PCR
  const [err, setErr]     = useState(null);
  const [busy, setBusy]   = useState(null);      // id being saved, or "read" / "confirm"
  const [msg, setMsg]     = useState(null);
  const [away, setAway]   = useState(null);      // Claude gave no answer about the charter
  const [edit, setEdit]   = useState(null);      // row being edited by the PMO ({} = new)
  const [showAside, setShowAside] = useState(false);
  const [hover, setHover] = useState(null);
  const [revise, setRevise] = useState(null);    // row being revised by the PMO
  const [just, setJust] = useState(null);        // row just ticked (plays the ring once)

  const load = useCallback(async () => {
    try {
      const r = await supa(`/rest/v1/project_deliverables?project_id=eq.${projectId}&select=*&order=sort_order.asc.nullslast,line_no.asc`,
                           {}, session.access_token);
      const list = Array.isArray(r) ? r : [];
      setRows(list);
      const pcrIds = [...new Set(list.map(x => x.pcr_id).filter(Boolean))];
      if (pcrIds.length) {
        const q = await supa(`/rest/v1/project_pcrs?id=in.(${pcrIds.join(",")})&select=id,change_name,pcr_label,pcr_date`, {}, session.access_token)
          .catch(() => []);
        setPcrs(Object.fromEntries((Array.isArray(q) ? q : []).map(x => [x.id, x])));
      }
      const ids = [...new Set(list.map(x => x.pdd_id).filter(Boolean))];
      if (seesPmo && ids.length) {
        const p = await supa(`/rest/v1/epdd_pdds?id=in.(${ids.join(",")})&select=id,pdd_number,epdd_status`, {}, session.access_token)
          .catch(() => []);
        setPdds(Object.fromEntries((Array.isArray(p) ? p : []).map(x => [x.id, x])));
      }
    } catch (e) { setErr(e.message); setRows([]); }
  }, [projectId, supa, session, seesPmo]);
  useEffect(() => { load(); }, [load]);

  const active = useMemo(() => (rows || []).filter(r => !r.superseded), [rows]);
  const aside  = useMemo(() => (rows || []).filter(r => r.superseded), [rows]);
  const drafts = active.filter(r => !r.confirmed);
  const done   = active.filter(r => DONE.has(r.status)).length;
  const totals = useMemo(() => {
    const m = {};
    active.forEach(r => { if (r.total != null) m[r.currency || "PKR"] = (m[r.currency || "PKR"] || 0) + Number(r.total); });
    return m;
  }, [active]);
  const fromPdd = active.some(r => r.source === "pdd");
  const revised = active.filter(r => r.revised_title);
  const anyRev = revised.length > 0;
  // What is actually being bought: a revised total where there is one, else the line's own.
  const revTotals = useMemo(() => {
    const m = {};
    active.forEach(r => { const t = r.revised_total ?? r.total; if (t != null) m[r.currency || "PKR"] = (m[r.currency || "PKR"] || 0) + Number(t); });
    return m;
  }, [active]);
  const totalsDiffer = Object.keys(revTotals).some(c => Number(revTotals[c] || 0) !== Number(totals[c] || 0));
  const pddLabel = (() => {
    const id = active.find(r => r.pdd_id)?.pdd_id; const p = id && pdds[id];
    return p ? `${p.pdd_number} · ${p.epdd_status}` : fromPdd ? "the linked PDD" : null;
  })();

  const patch = async (id, body) => {
    setBusy(id); setErr(null);
    try {
      await supa(`/rest/v1/project_deliverables?id=eq.${id}`, { method:"PATCH", headers:{ Prefer:"return=minimal" },
        body: JSON.stringify(body) }, session.access_token);
      await load();
    } catch (e) { setErr(e.message || "Could not save that."); }
    setBusy(null);
  };

  const charterKey = `charter:${projectId}`;
  const readCharter = async (gemini) => {
    setBusy("read"); setErr(null); setAway(null); setMsg("Reading the charter… usually under a minute, up to two.");
    let said = null;
    try {
      const times = (rs) => (Array.isArray(rs) ? rs : []).filter(r => r.source === "charter").map(r => r.updated_at || "").sort().pop() || null;
      const r = await readOnce(charterKey,
        () => supa("/functions/v1/deliverables-extract", { method:"POST", body: JSON.stringify({ project_id: projectId, ...(gemini ? { gemini: true } : {}) }) },
                   session.access_token),
        () => supa(`/rest/v1/project_deliverables?project_id=eq.${projectId}&source=eq.charter&select=source,updated_at&order=updated_at.desc&limit=1`, {}, session.access_token).then(times),
        times(rows));
      const no = claudeAway(r), res = r?.results?.[0] || {};
      if (no) setAway(no);
      else if (r?.ok === false) setErr(r.error || "The charter could not be read.");
      else if (r?.found) said = "The charter was read. Check the items, then confirm.";
      else if (res.skipped) said = `Not read: ${res.skipped}.`;
      else if (res.error) setErr(`The charter could not be read: ${res.error}`);
      else said = res.items?.length ? `${res.items.length} items read from ${res.file}${res.model ? ` by ${aiModelLabel(res.model)}` : ""}. Check them, then confirm.`
                                    : `Nothing found in ${res.file}${res.note ? `: ${res.note}` : "."}`;
      await load();
    } catch (e) { const no = claudeAway(e); if (no) setAway(no); else setErr(e.message || "The charter could not be read."); }
    setMsg(said); setBusy(null);
  };
  // Left during a reading and opened again: wait for that one.
  useEffect(() => { if (isPMO && isBeingRead(charterKey)) readCharter(); }, [charterKey]);   // eslint-disable-line react-hooks/exhaustive-deps

  const confirmAll = async () => {
    setBusy("confirm"); setErr(null);
    try {
      await supa(`/rest/v1/project_deliverables?project_id=eq.${projectId}&source=eq.charter&confirmed=eq.false&superseded=eq.false`,
        { method:"PATCH", headers:{ Prefer:"return=minimal" }, body: JSON.stringify({ confirmed: true }) }, session.access_token);
      await load();
    } catch (e) { setErr(e.message || "Could not confirm."); }
    setBusy(null);
  };

  if (rows === null) return <div style={{ padding:SP.lg, color:T.muted, fontSize:13 }}>Loading deliverables…</div>;
  injectDelivCss();

  // Value delivered vs awaited, in the list's main currency (what is actually bought: revised total where given).
  const cur = Object.keys(revTotals).sort((x, y) => (revTotals[y] || 0) - (revTotals[x] || 0))[0] || "PKR";
  const val = (r) => (r.currency || "PKR") === cur ? Number(r.revised_total ?? r.total ?? 0) || 0 : 0;
  const vDone = active.filter(r => DONE.has(r.status)).reduce((m, r) => m + val(r), 0);
  const vWaitPcr = active.filter(r => !DONE.has(r.status) && r.source === "pcr").reduce((m, r) => m + val(r), 0);
  const vWait = active.filter(r => !DONE.has(r.status) && r.source !== "pcr").reduce((m, r) => m + val(r), 0);
  const vAll = vDone + vWait + vWaitPcr;
  const curPre = cur === "PKR" ? "PKR " : cur + " ";
  const pcrN = active.filter(r => r.source === "pcr").length, restN = active.length - pcrN;
  const trackBg = T.mode === "dark" ? "rgba(255,255,255,0.09)" : "rgba(16,42,71,0.10)";

  return (
    <div>
      {/* Summary card (Wave 2): ring + value delivered / awaited bar; left out while the list is empty */}
      {active.length > 0 && <div data-deliv="summary" className="ds-rise" style={{ display:"flex", alignItems:"center", gap:SP.lg, flexWrap:"wrap",
        marginBottom:SP.md, padding: isCompact ? "12px 14px" : "14px 18px", borderRadius:R.lg, background:T.surface,
        border:`1px solid ${T.border}`, boxShadow:T.shadowSm }}>
        <div style={{ display:"flex", alignItems:"center", gap:SP.md, flex:"1 1 320px", minWidth:0 }}>
          <DelivRing T={T} done={done} total={active.length} />
          <div style={{ minWidth:0, flex:1 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
              <PackageCheck size={15} color={goldText(T)} />
              <span style={{ fontFamily:brandSerif(), fontSize:18, fontWeight:600, color:T.text, lineHeight:1.2 }}>
                {done} of {active.length} delivered
              </span>
              {anyRev && (
                <span data-deliv="revised-count" style={{ display:"inline-flex", alignItems:"center", gap:4, padding:"1px 8px", borderRadius:R.pill,
                  background:`${REV}1f`, border:`1px solid ${REV}55`, ...TYPE.caption, fontWeight:700, color:T.textOf(REV) }}>
                  <ArrowRightLeft size={11} /> {revised.length} revised
                </span>
              )}
            </div>
            {vAll > 0 && (
              <div style={{ marginTop:6 }}>
                <div style={{ fontSize:12.5, color:T.textSoft, fontVariantNumeric:"tabular-nums" }}>
                  <b style={{ color:T.textOf(DATA.positive) }}>{fmtM(vDone, { prefix: curPre }) === "—" ? `${curPre}0` : fmtM(vDone, { prefix: curPre })}</b> delivered
                  {" · "}<b style={{ color:T.text }}>{fmtM(vWait + vWaitPcr) === "—" ? "0" : fmtM(vWait + vWaitPcr)}</b> awaited
                  {vWaitPcr > 0 && <span style={{ color:T.textOf(PCR) }}> (incl. {fmtM(vWaitPcr)} from PCR)</span>}
                </div>
                <div aria-hidden="true" style={{ display:"flex", height:7, marginTop:5, maxWidth:520, borderRadius:R.pill, background:trackBg, overflow:"hidden" }}>
                  {vDone > 0 && <span className="ds-grow" style={{ width:`${vDone / vAll * 100}%`, background:DATA.positive }} />}
                  {vWait > 0 && <span className="ds-grow" style={{ width:`${vWait / vAll * 100}%`, background:T.mode === "dark" ? "rgba(255,255,255,0.16)" : "rgba(16,42,71,0.18)", animationDelay:"120ms" }} />}
                  {vWaitPcr > 0 && <span className="ds-grow" style={{ width:`${vWaitPcr / vAll * 100}%`, background:PCR, opacity:0.85, animationDelay:"240ms" }} />}
                </div>
              </div>
            )}
            <div style={{ ...TYPE.caption, color:T.dim, marginTop:5 }}>
              {Object.keys(totals).length > 0 && (totalsDiffer ? (
                <span data-deliv="revised-total" style={{ color:T.muted }}>
                  <span style={{ color:T.textOf(REV), fontWeight:700 }}>
                    Revised total {Object.entries(revTotals).map(([c, v]) => `${c} ${Number(v).toLocaleString("en")}`).join(" · ")}
                  </span>
                  {" · "}{fromPdd ? "PDD" : "listed"} {Object.entries(totals).map(([c, v]) => `${c} ${Number(v).toLocaleString("en")}`).join(" · ")}
                </span>
              ) : (
                <span style={{ color:T.muted }}>
                  {Object.entries(totals).map(([c, v]) => `${c} ${Number(v).toLocaleString("en")}`).join(" · ")}
                </span>
              ))}
              {(pddLabel || restN > 0) && <span>{Object.keys(totals).length ? " · " : ""}{pddLabel ? `from ${pddLabel}` : "from the charter"}</span>}
              {pcrN > 0 && <span data-deliv="pcr-count" style={{ color:T.textOf(PCR), fontWeight:700 }}>{(pddLabel || restN) ? " · " : ""}{pcrN} from PCR</span>}
            </div>
          </div>
        </div>
        {isPMO && (
          <div style={{ marginLeft:"auto", display:"flex", gap:SP.sm, flexWrap:"wrap" }}>
            {!fromPdd && (
              <Button T={T} size="sm" variant="ghost" icon={Sparkles} onClick={() => readCharter()} loading={busy === "read"}>
                {active.some(r => r.source === "charter") ? "Read the charter again" : "Read the charter"}
              </Button>
            )}
            <Button T={T} size="sm" variant="ghost" icon={Plus} onClick={() => setEdit({})}>Add item</Button>
          </div>
        )}
      </div>}

      {drafts.length > 0 && (
        <div style={{ display:"flex", gap:SP.sm, alignItems:"center", flexWrap:"wrap", marginBottom:SP.md, padding:"10px 13px",
          borderRadius:R.md, background:`${BRAND.gold}14`, border:`1px solid ${BRAND.gold}55` }}>
          <Sparkles size={14} color={T.textOf(BRAND.gold)} />
          <span style={{ fontSize:12.5, color:T.textSoft, flex:1, minWidth:200 }}>
            {drafts.length} item{drafts.length === 1 ? " was" : "s were"} read from the charter by the assistant.
            {isPMO ? " Check them against the charter, edit any that are wrong, then confirm." : " The PMO will confirm them."}
          </span>
          {isPMO && <Button T={T} size="sm" variant="primary" icon={Check} onClick={confirmAll} loading={busy === "confirm"}>Confirm all</Button>}
        </div>
      )}
      {msg && <div style={{ fontSize:12.5, color:T.muted, marginBottom:SP.sm }}>{msg}</div>}
      {err && <div style={{ fontSize:12.5, color:T.textOf(DATA.danger), marginBottom:SP.sm }}>{err}</div>}
      <ClaudeAway T={T} no={away} onRetry={() => readCharter()} onGemini={() => readCharter(true)} style={{ marginBottom:SP.md }} />

      {active.length === 0 ? (
        <div data-empty="deliverables" style={{ borderRadius:R.lg, border:`1px dashed ${T.borderStrong}`, background:T.surfaceRaised }}>
          <EmptyState T={T} icon={PackageCheck} tone={BRAND.gold} compact
            title="No deliverables listed yet"
            message={isPMO
              ? "Everything this project has to buy or hand over, item by item, ticked off as it arrives. Read the charter to draft the list, or add the items yourself."
              : "Everything this project has to buy or hand over, item by item. The PMO will list them from the project's charter."}
            action={isPMO ? (
              <div style={{ display:"flex", gap:SP.sm, flexWrap:"wrap", justifyContent:"center" }}>
                {!fromPdd && <GoldButton T={T} size="sm" icon={Sparkles} onClick={() => readCharter()} loading={busy === "read"}>Read the charter</GoldButton>}
                <Button T={T} size="sm" variant="ghost" icon={Plus} onClick={() => setEdit({})}>Add item</Button>
              </div>) : null} />
        </div>
      ) : (
        <div style={{ border:`1px solid ${T.border}`, borderRadius:R.lg, overflow:"hidden", background:T.surface }}>
          {!isCompact && (
            <div style={{ display:"grid", gridTemplateColumns: GRID, gap:SP.sm, padding:"7px 12px",
              background:T.card2, ...TYPE.label, fontSize:9.5, color:T.dim }}>
              <span title="Delivered" style={{ display:"inline-flex", justifyContent:"center" }}><Check size={11} /></span>
              <span>{anyRev ? (fromPdd ? "Item (PDD)" : "Item (original)") : "Item"}
                {anyRev && <span data-deliv="revised-head" style={{ color:T.textOf(REV) }}> · revised to</span>}</span>
              <span style={{ textAlign:"right" }}>Qty</span>
              <span style={{ textAlign:"right" }}>Unit cost</span><span style={{ textAlign:"right" }}>Total</span><span style={{ paddingLeft:12 }}>Note</span><span />
            </div>
          )}
          {(() => {
            // Sections (Wave 2): the PDD / charter lines first, then the lines added from a PCR, each under a small heading
            // when both kinds are present. Same rows, same order within each kind.
            const main = active.filter(r => r.source !== "pcr"), extra = active.filter(r => r.source === "pcr");
            const both = main.length > 0 && extra.length > 0;
            const head = (label, n, color, first) => (
              <div key={"h-" + label} style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 12px 6px",
                borderTop: first ? "none" : `1px solid ${T.border}`, background: T.pageAlt || T.card2 }}>
                <span style={{ width:6, height:6, borderRadius:R.pill, background:color }} />
                <span style={{ ...TYPE.label, fontSize:9.5, color: color === PCR ? T.textOf(PCR) : T.muted }}>{label}</span>
                <span style={{ ...TYPE.caption, color:T.dim }}>{n} item{n === 1 ? "" : "s"}</span>
              </div>
            );
            const srcLabel = fromPdd ? "From the PDD" : main.some(r => r.source === "charter") ? "From the charter" : "Listed by the PMO";
            const list = [...main, ...extra];
            return list.map((r, i) => {
            const isDone = DONE.has(r.status);
            const up = r.prev_total != null && r.total != null && Number(r.total) > Number(r.prev_total);
            const hot = hover === r.id;
            const on = CAN_HOVER ? { onMouseEnter:() => setHover(r.id), onMouseLeave:() => setHover(null) } : {};
            const toggle = () => { if (!canUpdate || busy === r.id) return; if (!isDone) setJust(r.id);
              patch(r.id, isDone
              ? { status:"not_started", status_date:null }
              : { status:"delivered", status_date:new Date().toISOString().slice(0,10) }); };
            const box = (
              <button onClick={toggle} disabled={!canUpdate || busy === r.id} aria-pressed={isDone}
                aria-label={isDone ? "Delivered; untick" : "Mark delivered"} title={isDone && r.status_date ? `Delivered ${fmtDay(r.status_date)}` : "Mark delivered"}
                className="pmo-focusable"
                style={{ position:"relative", width:20, height:20, borderRadius:5, flexShrink:0, cursor: canUpdate ? "pointer" : "default",
                  display:"inline-flex", alignItems:"center", justifyContent:"center", padding:0,
                  background: isDone ? DATA.positive : "transparent",
                  border:`1.5px solid ${isDone ? DATA.positive : T.borderStrong}`, transition:`all ${MOTION.fast}` }}>
                {isDone && <Check size={13} color="#fff" strokeWidth={3} className={just === r.id ? "deliv-pop" : undefined} />}
                {isDone && just === r.id && <span className="deliv-ring" style={{ border:`2px solid ${DATA.positive}` }} />}
              </button>
            );
            const priceTag = r.price_changed_at && (
              <span title={`Price changed ${fmtDay(r.price_changed_at)}: was ${money(r.prev_total, r.currency)}`}
                style={{ display:"inline-flex", alignItems:"center", gap:3, marginLeft:6, ...TYPE.caption, fontWeight:700,
                  color:T.textOf(up ? DATA.danger : DATA.positive) }}>
                {up ? <TrendingUp size={11} /> : <TrendingDown size={11} />}was {money(r.prev_total, r.currency)}
              </span>
            );
            const tools = isPMO && (
              <span style={{ display:"inline-flex", gap:2, opacity: hot || isCompact ? 1 : 0, transition:`opacity ${MOTION.fast}` }}>
                <button className="pmo-focusable pmo-btn" onClick={() => setRevise(r)} aria-label="Revise item"
                  title={r.revised_title ? "Change or undo the revision" : "Revise item (a different item is being bought)"}
                  style={{ background:"none", border:"none", color: r.revised_title ? T.textOf(REV) : T.dim, cursor:"pointer", padding:3 }}><ArrowRightLeft size={12} /></button>
                <button className="pmo-focusable pmo-btn" onClick={() => setEdit(r)} title="Edit item"
                  style={{ background:"none", border:"none", color:T.dim, cursor:"pointer", padding:3 }}><Pencil size={12} /></button>
                <button className="pmo-focusable pmo-btn" onClick={() => patch(r.id, { superseded: true })} title="Set aside"
                  style={{ background:"none", border:"none", color:T.dim, cursor:"pointer", padding:3 }}><X size={13} /></button>
              </span>
            );
            // Delivered = an emerald chip with the date and full-contrast text (no strike-through: achievement, not deletion).
            const doneChip = isDone && (
              <span data-deliv="done" style={{ display:"inline-flex", alignItems:"center", gap:3, marginLeft:7, verticalAlign:"1px",
                fontSize:10, fontWeight:800, letterSpacing:0.3, color:T.textOf(DATA.positive), background:DATA.positive + T.badge,
                border:`1px solid ${DATA.positive}55`, padding:"1px 7px", borderRadius:R.pill, whiteSpace:"nowrap" }}>
                <Check size={10} strokeWidth={3} /> {DELIV_STATUS[r.status]?.label || "Delivered"}{r.status_date ? ` ${fmtDay(r.status_date).replace(/ \d{4}$/, "")}` : ""}
              </span>
            );
            const title = (
              <span style={{ fontSize:13, color:T.text, fontWeight:600, lineHeight:1.4, overflowWrap:"anywhere" }}>
                {r.title}
                {!r.confirmed && <span style={{ ...TYPE.caption, fontWeight:700, color:T.textOf(BRAND.gold), marginLeft:6 }}>draft</span>}
                {r.source === "pcr" && (() => { const c = pcrs[r.pcr_id];
                  const tip = ["From the project change request", c?.change_name || c?.pcr_label, c?.pcr_date ? fmtDay(c.pcr_date) : ""].filter(Boolean).join(" · ");
                  return (
                    <span data-deliv="pcr" title={tip} style={{ display:"inline-flex", alignItems:"center", gap:3, marginLeft:7, verticalAlign:"1px",
                      fontSize:10, fontWeight:800, letterSpacing:0.4, color:T.textOf(PCR), background:PCR + T.badge,
                      border:`1px solid ${PCR}66`, padding:"1px 6px", borderRadius:R.pill, textDecoration:"none" }}>
                      <FileDiff size={10} /> PCR
                    </span>); })()}
                {doneChip}
                {priceTag}
              </span>
            );
            // Revision (Wave 2): an amber line under the item instead of a mostly empty column.
            const revLine = r.revised_title ? (
              <div data-deliv="revised" title={[revWho(r), r.revised_reason ? `Reason: ${r.revised_reason}` : ""].filter(Boolean).join("\n")}
                style={{ marginTop:4, padding:"2px 0 2px 8px", borderLeft:`2px solid ${REV}`, fontSize:12, lineHeight:1.45 }}>
                <span style={{ ...TYPE.caption, fontWeight:700, color:T.textOf(REV) }}><ArrowRightLeft size={10} style={{ verticalAlign:"-1px" }} /> Revised to: </span>
                <span style={{ color:T.text, fontWeight:600, overflowWrap:"anywhere" }}>{r.revised_title}</span>
                {revFigures(r) && <span style={{ color:T.textOf(REV) }}> · {revFigures(r)}</span>}
                {r.revised_reason && <div style={{ ...TYPE.caption, color:T.muted }}>{r.revised_reason}</div>}
              </div>
            ) : null;
            const note = canUpdate
              ? <span className="deliv-note" style={{ display:"block", minWidth:0, paddingLeft:isCompact ? 0 : 5 }}><NoteField T={T} value={r.note || ""} onSave={v => patch(r.id, { note: v || null })} /></span>
              : <span title={r.note || undefined} style={{ fontSize:12, color:T.muted, paddingLeft:isCompact ? 0 : 12, minWidth:0, overflow:"hidden",
                  display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflowWrap:"anywhere" }}>{r.note || ""}</span>;
            const firstOfKind = both && (i === 0 || i === main.length);
            const rowStyle = { borderTop: i && !firstOfKind ? `1px solid ${T.border}` : "none",
              background: hot ? T.surfaceRaised : r.source === "pcr" ? PCR + "0F" : isDone ? DATA.positive + "0A" : "transparent",
              boxShadow: isDone ? `inset 3px 0 0 ${DATA.positive}` : r.source === "pcr" ? `inset 3px 0 0 ${PCR}` : "none",
              transition:`background ${MOTION.fast}` };
            const header = firstOfKind ? (i === 0 ? head(srcLabel, main.length, T.dim || T.muted, true) : head("From PCR", extra.length, PCR, false)) : null;
            if (isCompact) return [header, (
              <div key={r.id} {...on} className="deliv-row" style={{ ...rowStyle, display:"flex", gap:10, padding:"9px 12px", alignItems:"flex-start" }}>
                <span style={{ paddingTop:1 }}>{box}</span>
                <div style={{ flex:1, minWidth:0 }}>
                  {title}
                  <div style={{ ...TYPE.caption, color:T.dim, marginTop:2 }}>
                    {qtyText(r)}{r.total != null ? ` · ${r.currency} ${Number(r.total).toLocaleString("en")}` : ""}
                  </div>
                  {revLine}
                  <div style={{ marginTop:4 }}>{note}</div>
                </div>
                {tools}
              </div>
            )];
            return [header, (
              <div key={r.id} {...on} className="deliv-row" style={{ ...rowStyle, display:"grid", gridTemplateColumns: GRID, gap:SP.sm,
                padding:"8px 12px", alignItems:"center" }}>
                {box}
                <div style={{ minWidth:0 }}>{title}{revLine}</div>
                <span style={{ fontSize:12.5, color:T.textSoft, textAlign:"right", whiteSpace:"nowrap" }}>{qtyText(r)}</span>
                <span style={{ fontSize:12.5, color:T.textSoft, textAlign:"right", whiteSpace:"nowrap" }}>{money(r.unit_cost, r.currency)}</span>
                <span style={{ fontSize:12.5, color:T.text, fontWeight:700, textAlign:"right", whiteSpace:"nowrap" }}>{money(r.total, r.currency)}</span>
                {note}
                {tools || <span />}
              </div>
            )];
            });
          })()}
        </div>
      )}

      {isPMO && aside.length > 0 && (
        <div style={{ marginTop:SP.lg }}>
          <button className="pmo-focusable pmo-btn" onClick={() => setShowAside(v => !v)}
            style={{ background:"none", border:"none", cursor:"pointer", color:T.muted, ...TYPE.caption }}>
            {showAside ? "Hide" : "Show"} {aside.length} set aside (no longer in the PDD, replaced, or removed)
          </button>
          {showAside && aside.map(r => (
            <div key={r.id} style={{ display:"flex", gap:SP.sm, alignItems:"center", padding:"6px 0", borderBottom:`1px solid ${T.border}`,
              fontSize:12, color:T.dim }}>
              <span style={{ flex:1, minWidth:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                {r.source === "charter" ? "Charter" : r.source === "pdd" ? "PDD" : r.source === "pcr" ? "PCR" : "PMO"} · {r.title}
              </span>
              <span>{qtyText(r)}</span>
              <Button T={T} size="sm" variant="ghost" icon={Undo2} onClick={() => patch(r.id, { superseded: false })}>Restore</Button>
            </div>
          ))}
        </div>
      )}

      {revise && (
        <ReviseDeliverable T={T} session={session} supa={supa} row={revise} fromPdd={revise.source === "pdd"}
          onClose={() => setRevise(null)} onSaved={() => { setRevise(null); load(); }} />
      )}
      {edit && (
        <EditDeliverable T={T} session={session} supa={supa} projectId={projectId} row={edit}
          nextOrder={(rows || []).reduce((m, r) => Math.max(m, r.sort_order || 0), 0) + 1}
          currency={active[0]?.currency || "PKR"} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />
      )}
    </div>
  );
}

function NoteField({ T, value, onSave }) {
  const [v, setV] = useState(value);
  const [focus, setFocus] = useState(false);
  useEffect(() => setV(value), [value]);
  return (
    <input value={v} onChange={e => setV(e.target.value)} placeholder="+ note" maxLength={200} title={v || undefined}
      onFocus={() => setFocus(true)}
      onBlur={() => { setFocus(false); if (v !== value) onSave(v.trim()); }}
      onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { setV(value); e.currentTarget.blur(); } }}
      style={{ width:"100%", boxSizing:"border-box", fontSize:12, fontFamily:TYPE.body.fontFamily, color:T.textSoft,
        padding:"4px 7px", borderRadius:R.sm, outline:"none",
        background: focus ? T.inputBg : "transparent", border:`1px solid ${focus ? T.inputBorder : "transparent"}` }} />
  );
}

function EditDeliverable({ T, session, supa, projectId, row, nextOrder, currency, onClose, onSaved }) {
  const isNew = !row.id;
  const [f, setF] = useState({ title: row.title || "", qty: row.qty ?? "", unit: row.unit || "",
    unit_cost: row.unit_cost ?? "", total: row.total ?? "", currency: row.currency || currency });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const num = (v) => v === "" || v == null ? null : Number(v);
  const save = async () => {
    if (!f.title.trim()) return setErr("Describe the item.");
    for (const k of ["qty", "unit_cost", "total"]) if (f[k] !== "" && !isFinite(Number(f[k]))) return setErr("Quantity and prices must be numbers.");
    setBusy(true); setErr(null);
    const total = f.total !== "" ? num(f.total) : (f.qty !== "" && f.unit_cost !== "" ? num(f.qty) * num(f.unit_cost) : null);
    const body = { title: f.title.trim(), qty: num(f.qty), unit: f.unit.trim() || null, unit_cost: num(f.unit_cost), total,
                   currency: f.currency || "PKR" };
    try {
      if (isNew) await supa("/rest/v1/project_deliverables", { method:"POST", headers:{ Prefer:"return=minimal" },
        body: JSON.stringify({ ...body, project_id: projectId, source: "pmo", sort_order: nextOrder }) }, session.access_token);
      else await supa(`/rest/v1/project_deliverables?id=eq.${row.id}`, { method:"PATCH", headers:{ Prefer:"return=minimal" },
        body: JSON.stringify(body) }, session.access_token);
      onSaved();
    } catch (e) { setErr(e.message || "Could not save."); }
    setBusy(false);
  };
  const inp = { background:T.inputBg, border:`1px solid ${T.inputBorder}`, borderRadius:R.sm, padding:"8px 10px",
    fontSize:13, color:T.text, fontFamily:TYPE.body.fontFamily, outline:"none", width:"100%", boxSizing:"border-box" };
  const lab = (t) => <div style={{ fontSize:11.5, color:T.muted, marginBottom:4 }}>{t}</div>;
  // Wave 2: the shared Dialog (Escape, focus trap, outside click, phone sheet).
  return (
    <Dialog T={T} title={isNew ? "Add deliverable" : "Edit deliverable"} icon={FileText} onClose={onClose}
      escape={!busy} closeOnOutside={!busy} width={560} zIndex={1350} aria-label={isNew ? "Add deliverable" : "Edit deliverable"}
      footer={<>
        <Button T={T} variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
        <GoldButton T={T} onClick={save} loading={busy}>{isNew ? "Add" : "Save"}</GoldButton>
      </>}>
        {row.source === "pdd" && (
          <div style={{ fontSize:11.5, color:T.textOf(DATA.warning), marginBottom:SP.sm, lineHeight:1.55 }}>
            This line comes from the PDD; the next change on E-PDD will set it back to the PDD's figures.
          </div>
        )}
        <label style={{ display:"block", marginBottom:SP.sm }}>{lab("Item")}
          <textarea rows={2} value={f.title} onChange={e => setF(s => ({ ...s, title: e.target.value }))} style={{ ...inp, resize:"vertical" }} />
        </label>
        <div style={{ display:"grid", gap:SP.sm, gridTemplateColumns:"repeat(auto-fit, minmax(110px, 1fr))", marginBottom:SP.sm }}>
          {[["qty","Quantity"],["unit","Unit"],["unit_cost","Unit cost"],["total","Total"],["currency","Currency"]].map(([k, t]) => (
            <label key={k} style={{ display:"block" }}>{lab(t)}
              <input value={f[k]} onChange={e => setF(s => ({ ...s, [k]: e.target.value }))} style={inp}
                inputMode={["qty","unit_cost","total"].includes(k) ? "decimal" : undefined} />
            </label>
          ))}
        </div>
        {err && <div style={{ fontSize:12.5, color:T.textOf(DATA.danger), marginTop:SP.sm }}>{err}</div>}
    </Dialog>
  );
}

/** Revise a line (PMO): what is actually being bought instead. The line itself stays as the PDD has it. */
function ReviseDeliverable({ T, session, supa, row, fromPdd, onClose, onSaved }) {
  const had = !!row.revised_title;
  const [f, setF] = useState({ title: row.revised_title || "", qty: row.revised_qty ?? "", unit: row.revised_unit || "",
    unit_cost: row.revised_unit_cost ?? "", total: row.revised_total ?? "", reason: row.revised_reason || "" });
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState(null);
  const num = (v) => v === "" || v == null ? null : Number(v);
  const send = async (body, which) => {
    setBusy(which); setErr(null);
    try {
      await supa(`/rest/v1/project_deliverables?id=eq.${row.id}`, { method:"PATCH", headers:{ Prefer:"return=minimal" },
        body: JSON.stringify(body) }, session.access_token);
      onSaved();
    } catch (e) { setErr(e.message || "Could not save."); setBusy(null); }
  };
  const save = () => {
    if (!f.title.trim()) return setErr("Describe the item that is being bought instead.");
    for (const k of ["qty", "unit_cost", "total"]) if (f[k] !== "" && !isFinite(Number(f[k]))) return setErr("Quantity and prices must be numbers.");
    const qty = num(f.qty), uc = num(f.unit_cost);
    const baseQty = qty ?? (row.qty != null ? Number(row.qty) : null);
    const total = f.total !== "" ? num(f.total) : (uc != null && baseQty != null ? baseQty * uc : null);
    send({ revised_title: f.title.trim(), revised_qty: qty, revised_unit: f.unit.trim() || null, revised_unit_cost: uc,
           revised_total: total, revised_reason: f.reason.trim() || null }, "save");
  };
  const undo = () => send({ revised_title: null, revised_qty: null, revised_unit: null, revised_unit_cost: null,
                            revised_total: null, revised_reason: null }, "undo");
  const inp = { background:T.inputBg, border:`1px solid ${T.inputBorder}`, borderRadius:R.sm, padding:"8px 10px",
    fontSize:13, color:T.text, fontFamily:TYPE.body.fontFamily, outline:"none", width:"100%", boxSizing:"border-box" };
  const lab = (t) => <div style={{ fontSize:11.5, color:T.muted, marginBottom:4 }}>{t}</div>;
  const origFig = [qtyText(row), row.unit_cost != null ? `unit ${money(row.unit_cost, row.currency)}` : null,
                   row.total != null ? `total ${money(row.total, row.currency)}` : null].filter(Boolean).join(" · ");
  // Live difference against the original (Wave 2): what the revised figures would make the line.
  const qN = num(f.qty), ucN = num(f.unit_cost);
  const liveTotal = f.total !== "" && isFinite(Number(f.total)) ? Number(f.total)
    : (ucN != null && isFinite(ucN) ? (qN ?? (row.qty != null ? Number(row.qty) : null)) * ucN : null);
  const diff = liveTotal != null && isFinite(liveTotal) && row.total != null ? liveTotal - Number(row.total) : null;
  const fmtDiff = (d) => { const a = Math.abs(d); const t = a >= 1e6 ? `${(a / 1e6).toFixed(1)}M` : a.toLocaleString("en", { maximumFractionDigits: 2 });
    return d === 0 ? "no change" : `${d > 0 ? "+" : "−"}${t}`; };

  return (
    <Dialog T={T} title="Revise deliverable" icon={ArrowRightLeft} tone={REV} onClose={onClose}
      escape={!busy} closeOnOutside={!busy} width={600} zIndex={1350} aria-label="Revise deliverable"
      sub={`When a different item is bought against this line, record it here. The original stays as ${fromPdd ? "the PDD has it" : "listed"} and both are shown.`}
      footer={<>
        {had && <Button T={T} variant="ghost" icon={Undo2} onClick={undo} loading={busy === "undo"} disabled={!!busy}>Undo revision</Button>}
        <span style={{ flex:1 }} />
        <Button T={T} variant="ghost" onClick={onClose} disabled={!!busy}>Cancel</Button>
        <GoldButton T={T} onClick={save} loading={busy === "save"} disabled={!!busy}>{had ? "Save revision" : "Revise"}</GoldButton>
      </>}>
        <div style={{ padding:"10px 12px", borderRadius:R.md, background:T.card2, border:`1px solid ${T.border}`, marginBottom:SP.sm }}>
          <div style={{ ...TYPE.label, fontSize:9.5, color:T.dim, marginBottom:4 }}>Original{fromPdd ? " (PDD)" : ""}{row.line_no != null ? ` · line ${row.line_no}` : ""}</div>
          <div style={{ fontSize:13, fontWeight:600, color:T.text, lineHeight:1.45, overflowWrap:"anywhere" }}>{row.title}</div>
          {origFig && <div style={{ ...TYPE.caption, color:T.muted, marginTop:2 }}>{origFig}</div>}
        </div>
        {/* Live strip: Original > Revised (difference) */}
        <div data-deliv="revise-diff" aria-live="polite" style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginBottom:SP.md,
          padding:"7px 12px", borderRadius:R.md, background:`${REV}14`, border:`1px solid ${REV}44`, fontSize:12.5, fontVariantNumeric:"tabular-nums" }}>
          <span style={{ color:T.muted }}>Original</span>
          <b style={{ color:T.text }}>{money(row.total, row.currency)}</b>
          <span style={{ color:T.textOf(REV) }}>›</span>
          <span style={{ color:T.muted }}>Revised</span>
          <b style={{ color:T.text }}>{liveTotal != null && isFinite(liveTotal) ? money(liveTotal, row.currency) : "unchanged"}</b>
          {diff != null && <span style={{ fontWeight:700, color: diff > 0 ? T.textOf(DATA.danger) : diff < 0 ? T.textOf(DATA.positive) : T.muted }}>({fmtDiff(diff)})</span>}
        </div>
        <div style={{ ...TYPE.label, fontSize:9.5, color:T.textOf(REV), marginBottom:6 }}>Revised to</div>
        <label style={{ display:"block", marginBottom:SP.sm }}>{lab("Item being bought instead")}
          <textarea rows={2} value={f.title} onChange={e => setF(s => ({ ...s, title: e.target.value }))} autoFocus
            placeholder="e.g. Dell OptiPlex 7020 instead of HP ProDesk 600" style={{ ...inp, resize:"vertical" }} />
        </label>
        <div style={{ display:"grid", gap:SP.sm, gridTemplateColumns:"repeat(auto-fit, minmax(110px, 1fr))", marginBottom:SP.sm }}>
          {[["qty","Quantity"],["unit","Unit"],["unit_cost","Unit cost"],["total","Total"]].map(([k, t]) => (
            <label key={k} style={{ display:"block" }}>{lab(t)}
              <input value={f[k]} onChange={e => setF(s => ({ ...s, [k]: e.target.value }))} style={inp}
                placeholder={k === "qty" ? (row.qty != null ? String(Number(row.qty)) : "") : k === "unit" ? (row.unit || "") : "unchanged"}
                inputMode={["qty","unit_cost","total"].includes(k) ? "decimal" : undefined} />
            </label>
          ))}
        </div>
        <div style={{ ...TYPE.caption, color:T.dim, marginBottom:SP.sm }}>Leave a figure blank if it did not change. A blank total is worked out from quantity × unit cost.</div>
        <label style={{ display:"block", marginBottom:SP.sm }}>{lab("Reason (optional)")}
          <input value={f.reason} onChange={e => setF(s => ({ ...s, reason: e.target.value }))} maxLength={300}
            placeholder="e.g. original model discontinued; selected in procurement" style={inp} />
        </label>
        {had && <div style={{ ...TYPE.caption, color:T.muted, marginBottom:SP.sm }}>{revWho(row)}</div>}
        {err && <div style={{ fontSize:12.5, color:T.textOf(DATA.danger) }}>{err}</div>}
    </Dialog>
  );
}
