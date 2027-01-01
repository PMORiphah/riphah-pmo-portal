import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { ClipboardCheck, Search, ArrowLeft, ExternalLink, RefreshCw, FileText, Paperclip,
         History, Download, Inbox, Clock, CheckCircle2, XCircle, PenLine,
         ListTree, Banknote, CalendarRange, AlertTriangle, Info, Copy, Link2, Ban, Undo2,
         ShieldCheck, Sparkles, Printer, FolderPlus, FolderKanban } from "lucide-react";
import { TYPE, SP, R, MOTION, BRAND, DATA } from "./theme.js";
import { Select, Input, Button, Surface, Tabs, EmptyState, CAN_HOVER } from "./ui.jsx";
import { storageUrl } from "./storageUrl.js";
import { canEditPmo } from "./headView.js";
import { pddApproved } from "./epddStatus.js";
import { PageHero, DataTable, NameCell, GoldButton } from "./ds.jsx";
import { brandSerif } from "./brandSerif.js";
// The PMO, or a PMO Review worker (settings.review_viewers, 24 Nov 2026): link / unlink, "Not in the plan", Check now.
// Creating a CAPEX project and marking PDDs seen stay with the PMO.
const canWork = (s) => canEditPmo(s) || !!s?.reviewWork;
import { fileLink } from "./fileLinks.js";
import { lazy, Suspense } from "react";
import { AI_ON } from "./aiFlags.js";
import { aiModelLabel } from "./ai/modelName.js";
import { ClaudeAway, claudeAway } from "./ai/ClaudeAway.jsx";
import { readOnce, isBeingRead } from "./ai/readOnce.js";
import { readNow, useFollow } from "./pmoSync.js";
import { wholeList } from "./quietCheck.js";
// Super AI (preview only): the second reading of a PDD, its own lazy chunk.
const PddSecondReading = AI_ON ? lazy(() => import("./ai/PddSecondReading.jsx").then(m => ({ default: m.PddSecondReading }))) : null;
// Super AI round 2: Claude's reading of each E-PDD attachment (epdd_file_readings), one lazy chunk for all three parts.
const epddFileAi = () => import("./ai/EpddFileAi.jsx");
const EpddFileReading = AI_ON ? lazy(() => epddFileAi().then(m => ({ default: m.FileReading }))) : null;
const EpddFilesStrip = AI_ON ? lazy(() => epddFileAi().then(m => ({ default: m.FileReadingsStrip }))) : null;
const EpddAttachmentsSay = AI_ON ? lazy(() => epddFileAi().then(m => ({ default: m.AttachmentsSay }))) : null;
const EPDD_READING_COLS = "id,epdd_file_id,pdd_id,file_name,category,doc_type,title,summary,facts,pages,status,error,model,confirmed,created_at";

// epdd-sync runs in Singapore, like its 5-minute pg_cron run (called from the browser it would run in the region nearest the PMO).
// The last reading that came to an end; its counts grow while the pages of new PDDs arrive.
const LAST_RUN = "/rest/v1/epdd_sync_runs?select=started_at,finished_at,ok,error,trigger,details_read,files_stored,files_failed&finished_at=not.is.null&trigger=neq.checks-over&order=started_at.desc&limit=1";
// What tells that something came in: the PDD a reading wrote last (one that brought nothing leaves them all alone), the newest check and file,
// and the last reading with approval histories, whose count grows as they arrive.
const NEWS = ["/rest/v1/epdd_pdds?select=last_synced_at&order=last_synced_at.desc.nullslast&limit=1", "/rest/v1/epdd_reviews?select=created_at&status=in.(done,failed)&order=created_at.desc&limit=1",
  "/rest/v1/epdd_files?select=fetched_at&order=fetched_at.desc.nullslast&limit=1", "/rest/v1/epdd_sync_runs?select=started_at,details_read&details_read=gt.0&order=started_at.desc&limit=1"];
const EPDD_SYNC = "/functions/v1/epdd-sync?forceFunctionRegion=ap-southeast-1";

/* ═══════════════════════════════════════════════════════════════════════════
   PMO REVIEW — PDDs from the E-PDD portal (pmo.riphah.edu.pk)

   The PMO Sync extension in the PMO's Chrome (src/pmoSync.js, tools/ps-sync)
   reads every PDD in E-PDD every 30 minutes; `epdd-intake` writes it into
   epdd_pdds / epdd_files, and `epdd-sync` (every 5 minutes) copies attachments,
   checks it and tells the PMO. A PDD waiting in the E-PDD portal's Manage PMO
   Form has queue = 'manage'; everything already processed there is
   'status'. This page only reads. The PMO approves or rejects in the E-PDD
   portal itself, which is why every PDD links back to it.

   PMO only, in the nav and in the database (RLS on every epdd_* table and on
   the epdd-files bucket).
   ═══════════════════════════════════════════════════════════════════════════ */

// Signed file links are built by storageUrl() (./storageUrl.js), the one place that adds /storage/v1.

const fmtM = (n) => {
  const v = parseFloat(n);
  if (!isFinite(v)) return "—";
  return v >= 1e6 ? (v / 1e6).toLocaleString("en", { minimumFractionDigits:1, maximumFractionDigits:2 }) + "M"
                  : v.toLocaleString("en");
};
const fmtFull = (n) => {
  const v = parseFloat(n);
  return isFinite(v) ? v.toLocaleString("en-PK", { maximumFractionDigits:2 }) : "—";
};
const fmtDate = (d) => d ? new Date(d.length === 10 ? d + "T00:00:00" : d)
  .toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" }) : "—";
const fmtDateTime = (d) => d ? new Date(d).toLocaleString("en-GB", { day:"numeric", month:"short",
  year:"numeric", hour:"numeric", minute:"2-digit", timeZone:"Asia/Karachi" }) : "—";
const ago = (d) => {
  if (!d) return "never";
  const s = Math.round((Date.now() - new Date(d)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return fmtDate(d);
};
const fmtBytes = (b) => b == null ? "" : b >= 1048576 ? (b / 1048576).toFixed(1) + " MB"
  : Math.max(1, Math.round(b / 1024)) + " KB";
const encodeStoragePath = (p) => p.split("/").map(encodeURIComponent).join("/");
const viewable = (f) => /^(application\/pdf|image\/|text\/plain)/.test(f?.mime || "")
  || /\.(pdf|png|jpe?g|gif|webp)$/i.test(f?.file_name || "");

// E-PDD status → colour. Anything still moving through approvals is blue.
const statusColor = (s, T) => {
  const x = String(s || "").toLowerCase();
  if (x.includes("not approved")) return DATA.danger;
  if (pddApproved(s)) return DATA.positive;
  if (/incomplete|closed|discarded/.test(x)) return T.muted;
  if (x.includes("in progress")) return DATA.warning;
  return DATA.info;
};
const decisionColor = (s) => {
  const x = String(s || "").toLowerCase();
  if (/reject|not approved|declin/.test(x)) return DATA.danger;
  if (/updat/.test(x)) return DATA.warning;
  if (/recommend|approv|forward/.test(x)) return DATA.positive;
  return DATA.info;
};

let stylesIn = false;
function useReviewStyles() {
  useEffect(() => {
    if (stylesIn) return;
    stylesIn = true;
    const el = document.createElement("style");
    el.textContent = `
@keyframes revIn    { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:none; } }
@keyframes revGlow  { 0%,100% { opacity:.2; transform:translate3d(-4%,-3%,0) scale(1); }
                      50%      { opacity:.38; transform:translate3d(4%,3%,0) scale(1.08); } }
@keyframes revPulse { 0%,100% { opacity:.5; } 50% { opacity:1; } }
@keyframes revSpin  { to { transform:rotate(360deg); } }
.rev-row  { animation: revIn .42s cubic-bezier(.22,.8,.3,1) backwards; }
.rev-glow { animation: revGlow 26s ease-in-out infinite; will-change: opacity, transform; }
.rev-dot  { animation: revPulse 2.4s ease-in-out infinite; }
.rev-spin { animation: revSpin 1s linear infinite; }
@media (prefers-reduced-motion: reduce) {
  .rev-row, .rev-glow, .rev-dot, .rev-spin { animation: none !important; }
}`;
    document.head.appendChild(el);
  }, []);
}

// strong (wave 1): the "Waiting on PMO" pill read brown on brown; a solid gold pill with navy text reads in both modes.
const Pill = ({ T, color, children, pulse, strong, title, style }) => (
  <span className={pulse && !strong ? "rev-dot" : ""} title={title} style={{ ...TYPE.caption, fontWeight:700, padding:"2px 9px",
    borderRadius:R.pill, background: strong ? `linear-gradient(135deg, ${color}, ${BRAND.goldDeep})` : `${color}${T.badge}`,
    color: strong ? BRAND.navyDeep : T.textOf(color), whiteSpace:"nowrap", boxShadow: strong ? `0 2px 8px ${color}44` : "none",
    display:"inline-flex", alignItems:"center", gap:4, ...style }}>
    {/* a strong pill keeps its text at full strength; only a small dot breathes */}
    {pulse && strong && <span className="rev-dot" aria-hidden="true" style={{ width:6, height:6, borderRadius:"50%", background:BRAND.navyDeep, flexShrink:0 }} />}
    {children}</span>
);

// One labelled block of PDD text. Empty fields say so, in the PMO's favour:
// a blank field is itself something to send back.
function Field({ T, label, children, empty }) {
  const blank = empty ?? (children == null || children === "" || (Array.isArray(children) && !children.length));
  return (
    <div style={{ padding:`${SP.md}px ${SP.lg}px`, borderTop:`1px solid ${T.border}` }}>
      <div style={{ ...TYPE.label, color:T.dim, marginBottom:5 }}>{label}</div>
      {blank
        ? <div style={{ fontSize:12.5, color:T.textOf(DATA.warning), fontStyle:"italic" }}>Not filled in</div>
        : <div style={{ fontSize:13, color:T.text, lineHeight:1.6, whiteSpace:"pre-wrap",
            overflowWrap:"anywhere" }}>{children}</div>}
    </div>
  );
}

/* ── Review (phase 3: code checks) ─────────────────────────────────────────
   The checks are run by epdd-sync (supabase/functions/epdd-sync/review.ts) and
   stored in epdd_reviews; this only shows them. Changing the plan project here
   saves the PMO's choice and asks the function to redo this one review. */
const CHECK_META = {
  fail: { c:DATA.danger,   Icon:XCircle,       word:"Needs changes" },
  warn: { c:DATA.warning,  Icon:AlertTriangle, word:"Look at" },
  info: { c:DATA.info,     Icon:Info,          word:"Note" },
  pass: { c:DATA.positive, Icon:CheckCircle2,  word:"Passed" },
};
const CHECK_GROUPS = ["Completeness", "Cost table", "Schedule", "Documents", "Budget"];
const STAGE_NAMES = { pdd_not_submitted:"PDD Not Submitted", df_review:"DF Review", ed_review:"ED Review",
  mt_review:"MT Review", approved:"Approved", closed:"Closed" };
export const verdictMeta = (v) => v === "needs_changes"
  ? { c:DATA.danger, label:"Needs changes", Icon:XCircle }
  : v === "ready" ? { c:DATA.positive, label:"Ready for decision", Icon:ShieldCheck }
  : { c:DATA.info, label:"Checking", Icon:RefreshCw };

function BudgetMatch({ T, session, supa, row, check, onRelink, busy }) {
  const [plan, setPlan] = useState(null);
  const [pick, setPick] = useState("");
  const linked = check.linked || null;
  const src = check.link_source || null;
  const cands = (check.candidates || []).filter(c => !linked || c.id !== linked.id);
  useEffect(() => {
    supa("/rest/v1/projects?select=id,name,code,campus,df_recommended_amount,workflow_stage&fiscal_year=eq.FY%2026-27&order=name.asc",
         {}, session.access_token).then(r => setPlan(Array.isArray(r) ? r : [])).catch(() => setPlan([]));
  }, [supa, session]);
  const line = (c) => `${c.campus || "—"} · DF PKR ${fmtFull(c.df)} · ${STAGE_NAMES[c.stage] || c.stage || "—"}`;
  return (
    <div style={{ marginTop:SP.sm, padding:`${SP.sm}px ${SP.md}px`, borderRadius:R.md, background:T.card2,
      border:`1px solid ${T.border}` }}>
      <div style={{ ...TYPE.label, color:T.dim, marginBottom:6 }}>FY 26-27 plan project</div>
      {linked ? (
        <div style={{ display:"flex", gap:SP.sm, alignItems:"center", flexWrap:"wrap" }}>
          <Link2 size={13} color={T.textOf(BRAND.blue)} />
          <div style={{ flex:"1 1 220px", minWidth:0 }}>
            <div style={{ fontSize:12.5, fontWeight:600, color:T.text }}>{linked.name}</div>
            <div style={{ ...TYPE.caption, color:T.muted }}>
              {line(linked)} · {src === "pmo" ? "chosen by you" : "matched automatically"}
            </div>
          </div>
          {src === "pmo" && onRelink && (
            <Button T={T} size="sm" variant="ghost" icon={Undo2} disabled={busy}
              onClick={() => onRelink(null, null)}>Back to automatic</Button>
          )}
        </div>
      ) : (
        <div style={{ ...TYPE.caption, color: src === "pmo" ? T.textOf(DATA.danger) : T.muted }}>
          {src === "pmo" ? "You marked this as not in the FY 26-27 plan." : "No project linked."}
          {src === "pmo" && onRelink && (
            <Button T={T} size="sm" variant="subtle" icon={Undo2} disabled={busy} style={{ marginLeft:8 }}
              onClick={() => onRelink(null, null)}>Undo</Button>
          )}
        </div>
      )}
      {cands.length > 0 && (
        <div style={{ marginTop:SP.sm }}>
          <div style={{ ...TYPE.caption, color:T.dim, marginBottom:4 }}>{linked ? "Other close projects" : "Closest projects"}</div>
          {cands.slice(0, 4).map(c => (
            <div key={c.id} style={{ display:"flex", gap:SP.sm, alignItems:"center", padding:"5px 0",
              borderTop:`1px solid ${T.border}`, flexWrap:"wrap" }}>
              <div style={{ flex:"1 1 220px", minWidth:0 }}>
                <div style={{ fontSize:12.5, color:T.text }}>{c.name}</div>
                <div style={{ ...TYPE.caption, color:T.muted }}>{line(c)} · {(c.why || []).join(", ")}</div>
              </div>
              {onRelink && <Button T={T} size="sm" variant="ghost" icon={Link2} disabled={busy}
                onClick={() => onRelink(c.id, "pmo")}>This one</Button>}
            </div>
          ))}
        </div>
      )}
      {onRelink && <div style={{ display:"flex", gap:SP.sm, marginTop:SP.sm, flexWrap:"wrap", alignItems:"center" }}>
        <Select T={T} size="sm" value={pick} onChange={e => setPick(e.target.value)} style={{ flex:"1 1 240px", minWidth:0 }}>
          <option value="">{plan ? "Choose another plan project…" : "Loading plan…"}</option>
          {(plan || []).map(pr => <option key={pr.id} value={pr.id}>{pr.name} ({pr.campus || "—"}, PKR {fmtM(pr.df_recommended_amount)})</option>)}
        </Select>
        <Button T={T} size="sm" variant="ghost" icon={Link2} disabled={!pick || busy}
          onClick={() => { onRelink(pick, "pmo"); setPick(""); }}>Link</Button>
        {!(src === "pmo" && !linked) && (
          <Button T={T} size="sm" variant="subtle" icon={Ban} disabled={busy}
            onClick={() => onRelink(null, "pmo")}>Not in the plan</Button>
        )}
      </div>}
    </div>
  );
}

// Wave 2: the verdict's checks as a ring (fail red, look-at amber, passed green), the verdict icon in the middle.
function ChecksRing({ T, fail, warn, pass, color, Icon, size = 46 }) {
  const total = fail + warn + pass || 1, r = size / 2 - 4, C = 2 * Math.PI * r;
  let off = 0;
  const seg = (v, c) => {
    if (!v) return null;
    const len = (v / total) * C, el = <circle key={c} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={c} strokeWidth="5"
      strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`} strokeDashoffset={-off} transform={`rotate(-90 ${size / 2} ${size / 2})`} />;
    off += len; return el;
  };
  return (
    <div role="img" aria-label={`${fail} to fix, ${warn} to look at, ${pass} passed`} style={{ position:"relative", width:size, height:size, flexShrink:0 }}>
      <svg width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={T.border} strokeWidth="5" />
        {seg(fail, DATA.danger)}{seg(warn, DATA.warning)}{seg(pass, DATA.positive)}
      </svg>
      <span style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center" }}><Icon size={17} color={T.textOf(color)} /></span>
    </div>
  );
}

function ReviewPanel({ T, session, supa, row, review, ai, isCompact, onChanged, claudeOff, onClaudeOff, attachmentsAi = null }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [copied, setCopied] = useState(false);
  const [showPassed, setShowPassed] = useState(false);
  const [useAi, setUseAi] = useState(true);
  const replyRef = useRef(null);

  // The AI reading, asked for by the PMO: for a PDD that has none, that failed, or that Gemini read.
  const [asked, setAsked] = useState({});            // { busy } | { no: Claude gave no answer, say }
  const isPMO = canEditPmo(session) && !window.__PMO_SIM__, pddKey = `pdd:${row.id}`;
  const readPdd = async (gemini) => {
    setAsked({ busy:true });
    let no = null, say = null;
    try {
      const r = await readOnce(pddKey,
        () => supa(EPDD_SYNC, { method:"POST", body: JSON.stringify({ ai: row.id, ...(gemini ? { gemini: true } : {}) }) }, session.access_token),
        () => supa(`/rest/v1/epdd_reviews?pdd_id=eq.${row.id}&model=like.ai-*&select=created_at&order=created_at.desc&limit=1`, {}, session.access_token).then(x => x?.[0]?.created_at),
        ai?.created_at);
      no = claudeAway(r);
      if (!no && r.ok === false) say = r.error || "The PDD could not be read.";
      else if (!no && !r.found && !r.ai?.length) say = "Its attachments are still being copied. Please try again in a few minutes.";
    } catch (e) { no = claudeAway(e); if (!no) say = `The PDD could not be read: ${e.message || "error"}`; }
    if (no?.unavailable) onClaudeOff?.();
    await onChanged?.();
    setAsked({ no, say });
  };
  // Left during a reading and opened again: wait for that one.
  useEffect(() => { if (isPMO && isBeingRead(pddKey)) readPdd(); }, [pddKey]);   // eslint-disable-line react-hooks/exhaustive-deps

  if (!review) return (
    <Surface T={T}>
      <div style={{ display:"flex", gap:8, alignItems:"center", color:T.muted, fontSize:13 }}>
        <RefreshCw size={14} className="rev-spin" /> Not reviewed yet. The checks run within 5 minutes of a PDD
        arriving, once all its files are copied.
      </div>
    </Surface>
  );

  const checks = Array.isArray(review.checks) ? review.checks : [];
  const n = (st) => checks.filter(c => c.status === st).length;
  const vm = verdictMeta(review.verdict);
  const aiChecks = ai?.status === "done" && Array.isArray(ai.checks) ? ai.checks : [];
  const codeReply = checks.filter(c => (c.status === "fail" || c.status === "warn") && c.comment)
    .sort((a, b) => (a.status === "fail" ? 0 : 1) - (b.status === "fail" ? 0 : 1))
    .map(c => c.comment);
  const aiReply = aiChecks.filter(c => c.status === "warn" && c.comment).map(c => c.comment);
  const reply = [...codeReply, ...(useAi ? aiReply : [])].join("\n");

  const relink = async (projectId, source) => {
    setBusy(true); setMsg(null);
    try {
      await supa(`/rest/v1/epdd_pdds?id=eq.${row.id}`, { method:"PATCH", headers:{ Prefer:"return=minimal" },
        body: JSON.stringify({ linked_project_id: projectId, link_source: source }) }, session.access_token);
      const r = await supa(EPDD_SYNC, { method:"POST", body: JSON.stringify({ review: row.id }) },
        session.access_token);
      if (r && r.ok === false) throw new Error(r.error || "The review could not be redone");
      await onChanged?.();
      setMsg("Saved. The budget check has been redone.");
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(reply); }
    catch { replyRef.current?.select(); document.execCommand?.("copy"); }
    setCopied(true); setTimeout(() => setCopied(false), 1800);
  };

  const aiReading = <AiReading T={T} ai={ai} isCompact={isCompact} asked={asked} waits={claudeOff || asked.no?.unavailable} onRead={isPMO ? readPdd : null} />;
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:SP.md }}>
      <Surface T={T} tone={vm.c} pad={isCompact ? SP.md : SP.lg}>
        <div style={{ display:"flex", gap:SP.md, alignItems:"flex-start", flexWrap:"wrap" }}>
          <ChecksRing T={T} fail={n("fail")} warn={n("warn")} pass={n("pass") + n("info")} color={vm.c} Icon={vm.Icon} />
          <div style={{ flex:"1 1 260px", minWidth:0 }}>
            <div style={{ ...TYPE.h3, fontSize:17, color:T.textOf(vm.c) }}>{vm.label}</div>
            <div style={{ fontSize:13, color:T.text, marginTop:3, lineHeight:1.55 }}>{review.summary}</div>
            <div style={{ ...TYPE.caption, color:T.dim, marginTop:4 }}>
              Code checks · {ago(review.created_at)} · these alone set the result
            </div>
          </div>
          <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
            {[["fail", n("fail")], ["warn", n("warn")], ["pass", n("pass")]].filter(([, k]) => k > 0).map(([st, k]) => (
              <Pill key={st} T={T} color={CHECK_META[st].c}>{k} {st === "fail" ? "to fix" : st === "warn" ? "to look at" : "passed"}</Pill>
            ))}
          </div>
        </div>
      </Surface>

      {/* Wave 2: groups with something to fix come first; all-clear groups fold into one row of green pills
          (Budget stays open: it holds the plan-project link). "Show all checks" opens them again. */}
      {(() => {
        const gl = CHECK_GROUPS.map(g => ({ g, list: checks.filter(c => c.group === g) })).filter(x => x.list.length);
        const rank = (x) => x.list.some(c => c.status === "fail") ? 0 : x.list.some(c => c.status === "warn") ? 1 : 2;
        const clear = gl.filter(x => !showPassed && x.g !== "Budget" && x.list.every(c => c.status === "pass" || c.status === "info"));
        const open = [...gl].filter(x => !clear.includes(x)).sort((a, b) => rank(a) - rank(b));
        return (<>
          {clear.length > 0 && (
            <button type="button" data-rev-allclear className="pmo-focusable pmo-btn" onClick={() => setShowPassed(true)} title="Show these checks"
              style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", padding:`${SP.sm + 2}px ${SP.lg}px`, borderRadius:R.lg,
                background:`${DATA.positive}${T.mode === "dark" ? "12" : "0F"}`, border:`1px solid ${DATA.positive}33`, cursor:"pointer",
                textAlign:"left", fontFamily:"inherit" }}>
              <CheckCircle2 size={15} color={T.textOf(DATA.positive)} />
              <span style={{ ...TYPE.label, color:T.text, marginRight:4 }}>All clear</span>
              {clear.map(x => <Pill key={x.g} T={T} color={DATA.positive}>{x.g} · {x.list.length}</Pill>)}
            </button>
          )}
          {open.map(({ g, list }) => {
        const shown = showPassed ? list : list.filter(c => c.status !== "pass" || c.id === "budget");
        const hidden = list.length - shown.length;
        return (
          <Surface key={g} T={T} pad={0}>
            <div style={{ padding:`${SP.sm + 2}px ${SP.lg}px`, display:"flex", alignItems:"center", gap:8,
              borderBottom:`1px solid ${T.border}` }}>
              <span style={{ ...TYPE.label, color:T.text }}>{g}</span>
              {list.every(c => c.status === "pass" || c.status === "info")
                ? <Pill T={T} color={DATA.positive}><CheckCircle2 size={10} /> all clear</Pill> : null}
              {hidden > 0 && <span style={{ ...TYPE.caption, color:T.dim, marginLeft:"auto" }}>{hidden} passed</span>}
            </div>
            {shown.map((c, i) => {
              const m = CHECK_META[c.status] || CHECK_META.info;
              return (
                <div key={c.id + i} className="rev-row" style={{ animationDelay:`${i * 35}ms`, display:"flex", gap:SP.md,
                  padding:`${SP.sm + 2}px ${SP.lg}px`, borderTop: i ? `1px solid ${T.border}` : "none" }}>
                  <m.Icon size={15} color={T.textOf(m.c)} style={{ flexShrink:0, marginTop:2 }} />
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:"flex", gap:8, alignItems:"baseline", flexWrap:"wrap" }}>
                      <span style={{ fontSize:13, fontWeight:600, color:T.text }}>{c.label}</span>
                      {c.status !== "pass" && <span style={{ ...TYPE.caption, fontWeight:700, color:T.textOf(m.c) }}>{m.word}</span>}
                    </div>
                    <div style={{ fontSize:12.5, color:T.textSoft, marginTop:2, lineHeight:1.55, overflowWrap:"anywhere" }}>{c.detail}</div>
                    {Array.isArray(c.items) && c.items.length > 0 && c.id !== "budget" && (
                      <ul style={{ margin:"6px 0 0", paddingLeft:18, fontSize:12.5, color:T.text, lineHeight:1.6 }}>
                        {c.items.map((it, k) => <li key={k} style={{ overflowWrap:"anywhere" }}>{it}</li>)}
                      </ul>
                    )}
                    {c.id === "budget" && (
                      <BudgetMatch T={T} session={session} supa={supa} row={row} check={c} busy={busy} onRelink={canWork(session) ? relink : null} />
                    )}
                  </div>
                </div>
              );
            })}
          </Surface>
        );
      })}
        </>);
      })()}
      <div style={{ display:"flex", gap:SP.sm, alignItems:"center", flexWrap:"wrap" }}>
        <Button T={T} size="sm" variant="ghost" onClick={() => setShowPassed(v => !v)}>
          {showPassed ? "Hide passed checks" : `Show all ${checks.length} checks`}
        </Button>
        {msg && <span style={{ ...TYPE.caption, color:T.muted }}>{busy ? "Working…" : msg}</span>}
        {busy && !msg && <span style={{ ...TYPE.caption, color:T.muted }}>Saving and re-checking…</span>}
      </div>

      {/* Super AI (preview): the second reading below has its own states, so the empty "Not read yet" placeholder shows only when there is no second reading either. */}
      {!(AI_ON && !ai) && aiReading}
      {AI_ON && PddSecondReading && (
        <Suspense fallback={null}><PddSecondReading T={T} session={session} supa={supa} row={row} isCompact={isCompact}
          fallback={!ai ? aiReading : null} /></Suspense>
      )}
      {attachmentsAi}

      <Surface T={T} pad={isCompact ? SP.md : SP.lg}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6, flexWrap:"wrap" }}>
          <span style={{ ...TYPE.label, color:T.text }}>Suggested reply to the submitter</span>
          {reply && (
            <Button T={T} size="sm" variant={copied ? "accent" : "ghost"} tone={DATA.positive} icon={copied ? CheckCircle2 : Copy}
              onClick={copy} style={{ marginLeft:"auto" }}>{copied ? "Copied" : "Copy"}</Button>
          )}
        </div>
        {reply ? (<>
          <div style={{ ...TYPE.caption, color:T.dim, marginBottom:8 }}>
            If you send it back, paste this into the reason box in the E-PDD portal and edit it as you like.
          </div>
          {aiReply.length > 0 && (
            <label style={{ display:"flex", alignItems:"center", gap:6, ...TYPE.caption, color:T.muted,
              marginBottom:8, cursor:"pointer" }}>
              <input type="checkbox" checked={useAi} onChange={e => setUseAi(e.target.checked)} />
              Include the AI reading's {aiReply.length} point{aiReply.length === 1 ? "" : "s"} (after the code checks)
            </label>
          )}
          <textarea ref={replyRef} readOnly value={reply} rows={Math.min(10, reply.split("\n").length + 2)}
            style={{ width:"100%", boxSizing:"border-box", resize:"vertical", padding:SP.md, borderRadius:R.md,
              border:`1px solid ${T.border}`, background:T.card2, color:T.text, fontSize:12.5, lineHeight:1.6,
              fontFamily:"inherit" }} />
        </>) : (
          <div style={{ fontSize:12.5, color:T.muted }}>
            Nothing to send back from the code checks.
            {aiReply.length > 0 && !useAi && (
              <label style={{ display:"flex", alignItems:"center", gap:6, ...TYPE.caption, marginTop:6, cursor:"pointer" }}>
                <input type="checkbox" checked={useAi} onChange={e => setUseAi(e.target.checked)} />
                Include the AI reading's points
              </label>
            )}
          </div>
        )}
      </Surface>
    </div>
  );
}


/* ── AI reading (phase 4) ───────────────────────────────────────────────────
   Claude's reading of the PDD text and quotations (epdd-sync/ai.ts). Guidance
   only: it never changes the result above. Every judgement quotes the PDD and
   the quote is checked in code; quoted amounts are compared by code.
   onRead (PMO only): read it now, for a PDD without a reading, after a failed
   one, after one by Gemini, and after one of before 2 Jan 2027, when the code
   still guessed which cost line a quoted item is; a later one by Claude stays. */
function AiReading({ T, ai, isCompact, asked = {}, waits, onRead }) {
  const [open, setOpen] = useState(true);
  const tone = DATA.info;
  const head = (
    <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
      <Sparkles size={14} color={T.textOf(tone)} />
      <span style={{ ...TYPE.label, color:T.text }}>AI reading</span>
      <span style={{ ...TYPE.caption, color:T.dim }}>guidance only · never changes the result</span>
    </div>
  );
  const doing = onRead && (asked.busy || asked.no || asked.say) && (<>
    {asked.busy && <div role="status" data-pdd-reading="" style={{ display:"flex", alignItems:"center", gap:8, fontSize:12.5, color:T.muted }}>
      <RefreshCw size={13} className="rev-spin" style={{ flexShrink:0 }} /> Reading the PDD… usually under a minute, up to two.</div>}
    <ClaudeAway T={T} no={asked.no} onRetry={() => onRead()} onGemini={() => onRead(true)} />
    {asked.say && <div role="status" style={{ fontSize:12.5, color:T.textOf(DATA.danger) }}>{asked.say}</div>}
  </>);
  const readButton = (label) => onRead && !asked.busy && !asked.no && (
    <Button T={T} size="sm" variant="ghost" icon={RefreshCw} onClick={() => onRead()} data-pdd-read="">{label}</Button>);
  if (!ai || ai.status !== "done") return (
    <Surface T={T} pad={isCompact ? SP.md : SP.lg}>
      {head}
      {!(asked.busy && !ai) && <div style={{ display:"flex", alignItems:"center", gap:SP.md, flexWrap:"wrap", fontSize:12.5, color:T.muted, marginTop:6 }}>
        <span style={{ flex:"1 1 220px" }}>{ai ? ai.summary || "The AI reading could not be done this time; it will be retried."
          : waits ? "Not read yet. It waits for Claude and is then read by itself." : "Not read yet. Claude reads every new PDD by itself within a few minutes."}</span>
        {readButton(ai ? "Read again" : "Read now")}
      </div>}
      {doing && <div style={{ marginTop:SP.md }}>{doing}</div>}
    </Surface>
  );
  const checks = Array.isArray(ai.checks) ? ai.checks : [];
  const warns = checks.filter(c => c.status === "warn").length;
  const model = aiModelLabel(String(ai.model || "").split(":")[1]) || "the AI";
  const older = onRead && checks.some(c => c.id === "ai_quotes" && !c.read);
  return (
    <Surface T={T} pad={0}>
      <button className="pmo-focusable" onClick={() => setOpen(o => !o)} aria-expanded={open}
        style={{ width:"100%", textAlign:"left", background:"none", border:"none", cursor:"pointer",
          padding:`${SP.sm + 2}px ${SP.lg}px`, borderBottom: open ? `1px solid ${T.border}` : "none",
          display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", color:"inherit", font:"inherit" }}>
        {head}
        <span style={{ marginLeft:"auto", display:"flex", gap:6, alignItems:"center" }}>
          {warns > 0 ? <Pill T={T} color={DATA.warning}>{warns} to look at</Pill>
                     : <Pill T={T} color={DATA.positive}><CheckCircle2 size={10} /> nothing further</Pill>}
          <span style={{ ...TYPE.caption, color:T.dim }}>{open ? "Hide" : "Show"}</span>
        </span>
      </button>
      {open && (<>
        {checks.map((c, i) => {
          const m = CHECK_META[c.status] || CHECK_META.info;
          return (
            <div key={c.id + i} className="rev-row" style={{ animationDelay:`${i * 35}ms`, display:"flex", gap:SP.md,
              padding:`${SP.sm + 2}px ${SP.lg}px`, borderTop: i ? `1px solid ${T.border}` : "none" }}>
              <m.Icon size={15} color={T.textOf(m.c)} style={{ flexShrink:0, marginTop:2 }} />
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ display:"flex", gap:8, alignItems:"baseline", flexWrap:"wrap" }}>
                  <span style={{ fontSize:13, fontWeight:600, color:T.text }}>{c.label}</span>
                  {c.status !== "pass" && <span style={{ ...TYPE.caption, fontWeight:700, color:T.textOf(m.c) }}>{m.word}</span>}
                </div>
                <div style={{ fontSize:12.5, color:T.textSoft, marginTop:2, lineHeight:1.55, overflowWrap:"anywhere" }}>{c.detail}</div>
                {Array.isArray(c.items) && c.items.length > 0 && (
                  <ul style={{ margin:"6px 0 0", paddingLeft:18, fontSize:12.5, color:T.text, lineHeight:1.6 }}>
                    {c.items.map((it, k) => <li key={k} style={{ overflowWrap:"anywhere" }}>{it}</li>)}
                  </ul>
                )}
              </div>
            </div>
          );
        })}
        <div style={{ ...TYPE.caption, color:T.dim, padding:`${SP.sm}px ${SP.lg}px ${SP.md}px`,
          borderTop:`1px solid ${T.border}`, display:"flex", alignItems:"center", gap:SP.sm, flexWrap:"wrap" }}>
          <span style={{ flex:"1 1 240px" }}>Read by {model} · {ago(ai.created_at)}. Quotes are checked against the PDD; quoted amounts are compared by code.{older ? " Since 2 January the quotations are compared item by item: read it again for that." : ""}</span>
          {(older || /gemini/i.test(ai.model)) && readButton("Read again")}
        </div>
        {doing && <div style={{ padding:`0 ${SP.lg}px ${SP.lg}px` }}>{doing}</div>}
      </>)}
    </Surface>
  );
}

/* ── Detail ─────────────────────────────────────────────────────────────── */
function PddDetail({ T, session, supa, row, files, review, ai, isCompact, onBack, onChanged, claudeOff, onClaudeOff, renderCreateProject }) {
  const [tab, setTab] = useState("review");
  const [creating, setCreating] = useState(false);
  const [createMsg, setCreateMsg] = useState(null);
  const budgetCheck = (Array.isArray(review?.checks) ? review.checks : []).find(c => c.id === "budget") || null;
  const linkedName = budgetCheck?.linked?.name || null;

  // The PMO created a CAPEX project from this PDD: link the two and redo the
  // budget check, as choosing a plan project on the Review tab does.
  const afterCreate = async (created) => {
    setCreating(false);
    if (!created?.id) { setCreateMsg("Project created. Link it to this PDD on the Review tab."); await onChanged?.(); return; }
    try {
      await supa(`/rest/v1/epdd_pdds?id=eq.${row.id}`, { method:"PATCH", headers:{ Prefer:"return=minimal" },
        body: JSON.stringify({ linked_project_id: created.id, link_source: "pmo" }) }, session.access_token);
      await supa(EPDD_SYNC, { method:"POST", body: JSON.stringify({ review: row.id }) }, session.access_token).catch(() => null);
      setCreateMsg(`Created "${created.name}" in CAPEX projects and linked it to this PDD.`);
    } catch (e) { setCreateMsg(`Project created, but linking it to the PDD failed (${e.message}). Link it on the Review tab.`); }
    await onChanged?.();
  };
  const [fileErr, setFileErr] = useState(null);
  // Super AI round 2: readings of this PDD's attachments, keyed by epdd_file_id (null while loading; empty when none or not allowed).
  const [fileAi, setFileAi] = useState(null);
  const [fileAiOpen, setFileAiOpen] = useState(null);
  useEffect(() => {
    if (!AI_ON) return;
    let alive = true;
    setFileAi(null);
    supa(`/rest/v1/epdd_file_readings?pdd_id=eq.${row.id}&select=${EPDD_READING_COLS}&order=epdd_file_id.asc`, {}, session.access_token)
      .then(r => { if (alive) setFileAi(new Map((Array.isArray(r) ? r : []).map(x => [String(x.epdd_file_id), x]))); })
      .catch(() => { if (alive) setFileAi(new Map()); });
    return () => { alive = false; };
  }, [row.id, session?.access_token, supa]);
  const fileAiSaved = (next) => setFileAi(m => { const n = new Map(m || []); n.set(String(next.epdd_file_id), next); return n; });
  // Review tab → a line of "What the attachments say" → that reading open on the Files tab.
  const openFileAi = (r) => {
    setFileAiOpen(String(r.epdd_file_id)); setTab("files");
    setTimeout(() => document.querySelector(`[data-ai-epdd-reading="${r.id}"]`)?.scrollIntoView({ block:"center", behavior:"smooth" }), 350);
  };
  const p = row.pdd || {};
  const items = p.items || [];
  const slots = p.file_slots || [];
  const approvals = Array.isArray(row.approvals) ? row.approvals : [];
  const sc = statusColor(row.epdd_status, T);
  const waiting = row.queue === "manage";

  // Stored copies, matched to the slots the PDD currently lists. A resubmitted
  // PDD can drop a file; only what it lists now is shown.
  const byKey = useMemo(() => {
    const m = {};
    for (const f of files) m[`${f.category}|${f.title}|${f.file_name}`] = f;
    return m;
  }, [files]);
  const selectedGroups = new Set(p.doc_types || []);
  const groups = useMemo(() => {
    const g = {};
    for (const s of slots) (g[s.group] ||= []).push(s);
    return Object.entries(g).filter(([name, list]) =>
      selectedGroups.has(name) || list.some(s => s.file));
  }, [slots]);   // eslint-disable-line react-hooks/exhaustive-deps
  const attached = slots.filter(s => s.file).length;

  // iOS blocks window.open after an await, so the tab is opened first and
  // pointed at the signed link once it arrives.
  const openFile = async (f, download) => {
    setFileErr(null);
    const w = download ? null : window.open("", "_blank");
    if (w) w.opener = null;                                  // whatever the file is, it can never reach the portal's own tab
    try {
      // Cloudflare R2 first (no Supabase bandwidth, see fileLinks.js); Supabase as before when it has no link.
      let url = await fileLink("epdd-files", f.storage_path, session.access_token, { download: download ? f.file_name : null });
      if (!url) {
        const res = await supa(`/storage/v1/object/sign/epdd-files/${encodeStoragePath(f.storage_path)}`,
          { method:"POST", body: JSON.stringify({ expiresIn: 120 }) }, session.access_token);
        if (!res.signedURL) throw new Error("Could not create a link for this file");
        url = storageUrl(res.signedURL);
        if (download) url += (url.includes("?") ? "&" : "?") + "download=" + encodeURIComponent(f.file_name);
      }
      if (w) w.location.href = url; else window.location.href = url;
    } catch (e) { if (w) w.close(); setFileErr(e.message); }
  };

  // The charter (the PDD as the E-PDD portal prints it). A PDF when there is one:
  // the E-PDD's own, or one printed from its print page (the 47 at launch). A PDD
  // that arrives later always has the print page, which is printed from here.
  const charters = files.filter(f => (f.category === "charter" || f.category === "charter_html") && f.status === "stored");
  const charterPdf = charters.find(f => f.category === "charter" && !/earlier/i.test(f.title || ""));
  const charterHtml = charters.find(f => f.category === "charter_html");
  const charterMain = charterPdf || charterHtml || charters[0] || null;
  // The stored attachments the assistant reads (every stored copy but the charter print page).
  const aiReadable = files.filter(f => f.status === "stored" && f.category !== "charter_html");
  const fileAiFor = (f) => {
    const r = AI_ON && f && fileAi ? fileAi.get(String(f.id)) : null;
    if (!r) return null;
    return (
      <Suspense fallback={null}>
        <EpddFileReading T={T} session={session} supa={supa} reading={r} canConfirm={canEditPmo(session)} isCompact={isCompact}
          defaultOpen={fileAiOpen === String(f.id)} onSaved={fileAiSaved} onOpenFile={() => openFile(f, false)} />
      </Suspense>
    );
  };

  // The printed PDD holds what many people typed into E-PDD, and this window belongs to the portal: nothing in it may run.
  const NOTHING_RUNS = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src https: 'unsafe-inline'; font-src https: data:; form-action 'none'">`;
  const printCharter = async (f) => {
    setFileErr(null);
    const w = window.open("", "_blank");
    if (w) w.opener = null;
    try {
      let url = await fileLink("epdd-files", f.storage_path, session.access_token);
      if (!url) {
        const res = await supa(`/storage/v1/object/sign/epdd-files/${encodeStoragePath(f.storage_path)}`,
          { method:"POST", body: JSON.stringify({ expiresIn: 120 }) }, session.access_token);
        if (!res.signedURL) throw new Error("Could not create a link for the charter");
        url = storageUrl(res.signedURL);
      }
      const html = await (await fetch(url)).text();
      if (!w) throw new Error("Allow pop-ups to print the charter");
      // Its images and styles live on the E-PDD portal; the base tag points them there.
      w.document.open();
      w.document.write(`<!doctype html><html><head>${NOTHING_RUNS}<base href="https://pmo.riphah.edu.pk/">${html.replace(/^\s*<!doctype[^>]*>/i, "")}`);
      w.document.close();
      w.onload = () => { w.focus(); w.print(); };
      setTimeout(() => { try { w.focus(); w.print(); } catch { /* closed */ } }, 1500);
    } catch (e) { if (w) w.close(); setFileErr(e.message); }
  };
  const openCharter = (f) => f.category === "charter_html" ? printCharter(f) : openFile(f, false);

  const lineSum = items.reduce((s, it) => s + (parseFloat(it.total) || 0), 0);

  return (
    <div className="rev-row">
      <button className="pmo-focusable pmo-btn" onClick={onBack}
        style={{ display:"inline-flex", alignItems:"center", gap:6, background:"none", border:"none",
          cursor:"pointer", color:T.muted, padding:"2px 0", marginBottom:SP.md, ...TYPE.caption, fontSize:12.5 }}>
        <ArrowLeft size={14} /> PMO Review
      </button>

      <Surface T={T} tone={waiting ? BRAND.gold : sc} pad={isCompact ? SP.md : SP.lg} style={{ marginBottom:SP.md }}>
        <div style={{ display:"flex", gap:SP.md, alignItems:"flex-start", flexWrap:"wrap" }}>
          <div style={{ flex:"1 1 320px", minWidth:0 }}>
            <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
              <span style={{ ...TYPE.mono, fontSize:10.5, color:T.dim }}>{row.pdd_number}</span>
              {waiting && <Pill T={T} color={BRAND.gold} pulse strong>Waiting on PMO</Pill>}
              <Pill T={T} color={sc}>{row.epdd_status || "—"}</Pill>
              {row.changed_at && <Pill T={T} color={DATA.warning}><PenLine size={10} /> Resubmitted {ago(row.changed_at)}</Pill>}
            </div>
            <div style={{ fontFamily:brandSerif(), fontWeight:600, fontSize: isCompact ? 19 : 24, color:T.text, lineHeight:1.25, marginTop:6, letterSpacing:"-0.01em" }}>
              {row.project_name}
            </div>
            <div style={{ ...TYPE.caption, color:T.muted, marginTop:4, lineHeight:1.6 }}>
              {row.campus || "No campus"} · {row.project_type || "Type not given"} · {row.cost_center || "No cost centre"}
              <br />Initiated by {row.initiated_by || "—"}{row.initiated_by_designation ? ` (${row.initiated_by_designation})` : ""}
              {row.su_head ? ` · SU head ${row.su_head}` : ""} · received {fmtDateTime(row.received_at)}
            </div>
            {/* Wave 1: the linked-project pill sat with the buttons and pushed the header chips onto two lines at 1366 */}
            {row.linked_project_id && (
              <div style={{ marginTop:6 }}>
                <Pill T={T} color={BRAND.blue} title={linkedName || undefined} style={{ maxWidth:"100%", overflow:"hidden", textOverflow:"ellipsis" }}>
                  <FolderKanban size={10} style={{ flexShrink:0 }} /> In CAPEX projects{linkedName ? `: ${linkedName}` : ""}</Pill>
              </div>
            )}
          </div>
          <div style={{ display:"flex", gap:SP.sm, flexWrap:"wrap", alignItems:"center",
            flex: isCompact ? "1 1 100%" : "0 1 auto", minWidth:0 }}>
            {renderCreateProject && !row.linked_project_id && (
              <Button T={T} size="sm" variant="ghost" icon={FolderPlus} onClick={() => { setCreateMsg(null); setCreating(true); }}>
                Create CAPEX project
              </Button>
            )}
            {charterMain && (
              <Button T={T} size="sm" variant="ghost" icon={charterMain.category === "charter_html" ? Printer : FileText}
                onClick={() => openCharter(charterMain)}>
                {charterMain.category === "charter_html" ? "Print charter" : "Charter (PDF)"}
              </Button>
            )}
            <a href={row.epdd_url} target="_blank" rel="noopener noreferrer" className="pmo-focusable"
              style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"8px 14px", borderRadius:R.sm,
                background:T.blue, color:"#fff", textDecoration:"none", fontSize:12.5, fontWeight:600,
                boxShadow:`0 2px 10px ${T.blue}44` }}>
              Open in E-PDD portal <ExternalLink size={13} />
            </a>
          </div>
        </div>
        <div style={{ display:"grid", gap:SP.sm, marginTop:SP.md, gridTemplateColumns: isCompact ? "1fr 1fr" : "repeat(auto-fit, minmax(150px, 1fr))" }}>
          {[["Grand total", `${p.currency || "PKR"} ${fmtFull(row.grand_total)}`],
            ["Estimated total cost", `${p.currency || "PKR"} ${fmtFull(row.estimated_total)}`],
            ["Start → finish", `${fmtDate(row.start_date)} → ${fmtDate(row.finish_date)}`],
            ["Duration", p.estimated_duration || "—"],
            ["Attachments", `${attached}`]].map(([k, v]) => (
            <div key={k} style={{ padding:"8px 12px", borderRadius:R.md, background:T.card2,
              border:`1px solid ${T.border}`, minWidth:0 }}>
              <div style={{ ...TYPE.label, color:T.muted, fontSize:9.5 }}>{k}</div>
              <div style={{ fontSize:13.5, fontWeight:700, color:T.text, marginTop:2, fontVariantNumeric:"tabular-nums", overflowWrap:"anywhere" }}>{v}</div>
            </div>
          ))}
        </div>
      </Surface>

      {createMsg && (
        <div style={{ fontSize:12.5, color:T.text, marginBottom:SP.sm, padding:`${SP.sm}px ${SP.md}px`, borderRadius:R.md,
          background:`${BRAND.blue}14`, border:`1px solid ${BRAND.blue}33` }}>{createMsg}</div>
      )}
      {creating && renderCreateProject({ row, candidates: budgetCheck?.candidates || [],
        onDone: afterCreate, onClose: () => setCreating(false) })}
      {fileErr && tab !== "files" && (
        <div style={{ fontSize:12.5, color:T.textOf(DATA.danger), marginBottom:SP.sm }}>{fileErr}</div>
      )}
      <div style={{ ...TYPE.caption, color:T.muted, display:"flex", alignItems:"center", gap:6,
        marginBottom:SP.md, padding:`${SP.sm}px ${SP.md}px`, borderRadius:R.md,
        background:`${BRAND.blue}${T.wash}`, border:`1px solid ${T.border}` }}>
        <ClipboardCheck size={13} color={T.textOf(BRAND.blue)} />
        Read-only copy. Approve or reject in the E-PDD portal.
      </div>

      <div className="pmo-scroll" style={{ overflowX: isCompact ? "auto" : "visible", marginBottom:SP.lg }}>
        <Tabs T={T} active={tab} onChange={setTab} isMobile={isCompact}
          tabs={[
            { id:"review",  label:"Review", Icon:ClipboardCheck },
            { id:"details", label:"PDD details", Icon:FileText },
            { id:"cost",    label:`Cost table (${items.length})`, Icon:Banknote },
            { id:"files",   label:`Files (${attached})`, Icon:Paperclip },
            { id:"history", label:`Approval history (${approvals.length})`, Icon:History },
          ]} />
      </div>

      {tab === "review" && (
        <ReviewPanel T={T} session={session} supa={supa} row={row} review={review} ai={ai} isCompact={isCompact}
          onChanged={onChanged} claudeOff={claudeOff} onClaudeOff={onClaudeOff}
          attachmentsAi={AI_ON && fileAi && fileAi.size > 0 ? (
            <Suspense fallback={null}><EpddAttachmentsSay T={T} readings={fileAi} readable={aiReadable} onOpen={openFileAi} isCompact={isCompact} /></Suspense>) : null} />
      )}

      {tab === "details" && (
        <Surface T={T} pad={0}>
          <Field T={T} label="Problem">{p.problem}</Field>
          <Field T={T} label="Opportunity">{p.opportunity}</Field>
          <Field T={T} label="Proposed solution">{p.proposed_solution}</Field>
          <Field T={T} label="Related target">{p.related_target}</Field>
          <Field T={T} label="Objectives">{p.objectives}</Field>
          <Field T={T} label="Success criteria">{p.success_criteria}</Field>
          <Field T={T} label="Project description">{p.description}</Field>
          <Field T={T} label="Stakeholders">{p.stakeholders}</Field>
          <Field T={T} label="Risks" empty={!(p.risks || []).length}>
            {(p.risks || []).map((r, i) => (
              <div key={i} style={{ display:"flex", gap:SP.sm, alignItems:"baseline", marginBottom:4 }}>
                <Pill T={T} color={/high|critical/i.test(r.impact) ? DATA.danger : /medium/i.test(r.impact) ? DATA.warning : DATA.info}>
                  {r.impact || "impact not given"}
                </Pill>
                <span>{r.risk || <em style={{ color:T.muted }}>No description</em>}</span>
              </div>
            ))}
          </Field>
          <Field T={T} label="Technical experts" empty={!(p.experts || []).length}>
            {(p.experts || []).map((e, i) => (
              <div key={i}>{e.name || "—"}{e.email ? ` · ${e.email}` : ""}{e.contact ? ` · ${e.contact}` : ""}</div>
            ))}
          </Field>
          <Field T={T} label="Strategic themes">{(p.strategic_themes || []).join(" · ")}</Field>
          <Field T={T} label="Strategic priorities">{(p.strategic_priorities || []).join(" · ")}</Field>
          <Field T={T} label="Supporting document types">{(p.doc_types || []).join(" · ")}</Field>
          <Field T={T} label="PDD date">{fmtDate(p.date)}</Field>
        </Surface>
      )}

      {tab === "cost" && (
        <Surface T={T} pad={0} style={{ overflow:"hidden" }}>
          {items.length === 0 ? (
            <div style={{ padding:SP.xl, color:T.textOf(DATA.warning), fontSize:13 }}>No cost lines were entered.</div>
          ) : isCompact ? (
            <div>
              {items.map((it, i) => (
                <div key={i} style={{ padding:`${SP.md}px ${SP.lg}px`, borderTop: i ? `1px solid ${T.border}` : "none" }}>
                  <div style={{ fontSize:12.5, color:T.text, whiteSpace:"pre-wrap", lineHeight:1.5 }}>{i + 1}. {it.description || "—"}</div>
                  <div style={{ ...TYPE.caption, color:T.muted, marginTop:4 }}>
                    {fmtFull(it.qty)} {it.unit} × {fmtFull(it.unit_cost)}
                  </div>
                  <div style={{ fontSize:13, fontWeight:700, color:T.text, marginTop:2 }}>{fmtFull(it.total)}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="pmo-scroll" style={{ overflowX:"auto" }}>
              <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12.5 }}>
                <thead>
                  <tr style={{ background:T.card2 }}>
                    {["#", "Description of items", "Unit", "Qty", "Unit cost", "Total cost"].map((h, i) => (
                      <th key={h} style={{ ...TYPE.label, color:T.dim, padding:"9px 12px",
                        textAlign: i >= 3 ? "right" : "left", borderBottom:`1px solid ${T.border}`,
                        whiteSpace:"nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, i) => (
                    <tr key={i} style={{ borderBottom:`1px solid ${T.border}` }}>
                      <td style={{ padding:"9px 12px", color:T.dim, verticalAlign:"top" }}>{i + 1}</td>
                      <td style={{ padding:"9px 12px", color:T.text, whiteSpace:"pre-wrap", lineHeight:1.5,
                        minWidth:260 }}>{it.description || "—"}</td>
                      <td style={{ padding:"9px 12px", color:T.muted, whiteSpace:"nowrap", verticalAlign:"top" }}>{it.unit || "—"}</td>
                      <td style={{ padding:"9px 12px", textAlign:"right", verticalAlign:"top" }}>{fmtFull(it.qty)}</td>
                      <td style={{ padding:"9px 12px", textAlign:"right", verticalAlign:"top", whiteSpace:"nowrap" }}>{fmtFull(it.unit_cost)}</td>
                      <td style={{ padding:"9px 12px", textAlign:"right", verticalAlign:"top", whiteSpace:"nowrap",
                        fontWeight:600, color:T.text }}>{fmtFull(it.total)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={5} style={{ padding:"10px 12px", textAlign:"right", ...TYPE.label, color:T.muted }}>
                      Grand total (as entered)
                    </td>
                    <td style={{ padding:"10px 12px", textAlign:"right", fontWeight:800, color:T.text, whiteSpace:"nowrap" }}>
                      {p.currency || "PKR"} {fmtFull(row.grand_total)}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={5} style={{ padding:"0 12px 10px", textAlign:"right", ...TYPE.caption, color:T.dim }}>
                      Sum of the lines
                    </td>
                    <td style={{ padding:"0 12px 10px", textAlign:"right", ...TYPE.caption, color:T.dim, whiteSpace:"nowrap" }}>
                      {fmtFull(lineSum)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Surface>
      )}

      {tab === "files" && (
        <div style={{ display:"flex", flexDirection:"column", gap:SP.md }}>
          {fileErr && <div style={{ fontSize:12.5, color:T.textOf(DATA.danger) }}>{fileErr}</div>}
          {AI_ON && fileAi && fileAi.size > 0 && (
            <Suspense fallback={null}><EpddFilesStrip T={T} readings={fileAi} readable={aiReadable} /></Suspense>
          )}
          {charters.length > 0 && (
            <Surface T={T} pad={0}>
              <div style={{ padding:`${SP.sm + 2}px ${SP.lg}px`, display:"flex", alignItems:"center", gap:8,
                borderBottom:`1px solid ${T.border}` }}>
                <span style={{ ...TYPE.label, color:T.text }}>Charter</span>
                <span style={{ ...TYPE.caption, color:T.dim }}>the PDD as the E-PDD portal prints it</span>
              </div>
              {charters.map((f, i) => (
                <div key={f.id} style={{ display:"flex", alignItems:"center", gap:SP.md, flexWrap:"wrap",
                  padding:`${SP.sm + 2}px ${SP.lg}px`, borderTop: i ? `1px solid ${T.border}` : "none" }}>
                  <FileText size={14} color={T.muted} style={{ flexShrink:0 }} />
                  <div style={{ flex:"1 1 220px", minWidth:0 }}>
                    <div style={{ fontSize:12.5, fontWeight:600, color:T.text }}>{f.title}</div>
                    <div style={{ ...TYPE.caption, color:T.muted, overflowWrap:"anywhere" }}>
                      {f.category === "charter_html" ? "Print page from the E-PDD portal" : f.file_name}
                      {f.size_bytes ? ` · ${fmtBytes(f.size_bytes)}` : ""}
                    </div>
                  </div>
                  <div style={{ display:"flex", gap:6 }}>
                    {f.category === "charter_html"
                      ? <Button T={T} size="sm" variant="ghost" icon={Printer} onClick={() => printCharter(f)}>Print</Button>
                      : <>
                          <Button T={T} size="sm" variant="ghost" icon={ExternalLink} onClick={() => openFile(f, false)}>Open</Button>
                          <Button T={T} size="sm" variant="ghost" icon={Download} onClick={() => openFile(f, true)}>Save</Button>
                        </>}
                  </div>
                  {fileAiFor(f)}
                </div>
              ))}
            </Surface>
          )}
          {groups.length === 0 && (
            <Surface T={T}><div style={{ color:T.textOf(DATA.warning), fontSize:13 }}>No supporting documents were attached.</div></Surface>
          )}
          {groups.map(([name, list]) => (
            <Surface key={name} T={T} pad={0}>
              <div style={{ padding:`${SP.sm + 2}px ${SP.lg}px`, display:"flex", alignItems:"center", gap:8,
                borderBottom:`1px solid ${T.border}` }}>
                <span style={{ ...TYPE.label, color:T.text }}>{name}</span>
                {!selectedGroups.has(name) && <span style={{ ...TYPE.caption, color:T.dim }}>(not selected as a document type)</span>}
              </div>
              {list.map((s, i) => {
                const f = s.file ? byKey[`${s.category}|${s.title}|${s.file}`] : null;
                return (
                  <div key={i} style={{ display:"flex", alignItems:"center", gap:SP.md, flexWrap:"wrap",
                    padding:`${SP.sm + 2}px ${SP.lg}px`, borderTop: i ? `1px solid ${T.border}` : "none" }}>
                    <Paperclip size={14} color={s.file ? T.muted : T.textOf(DATA.warning)} style={{ flexShrink:0 }} />
                    <div style={{ flex:"1 1 220px", minWidth:0 }}>
                      <div style={{ fontSize:12.5, fontWeight:600, color:T.text }}>{s.title}</div>
                      <div style={{ ...TYPE.caption, color: s.file ? T.muted : T.textOf(DATA.warning),
                        overflowWrap:"anywhere" }}>
                        {s.file ? `${s.file.replace(/^\d+_/, "")}${f?.size_bytes ? ` · ${fmtBytes(f.size_bytes)}` : ""}`
                                : "Not attached"}
                      </div>
                    </div>
                    {s.file && (!f || f.status === "pending") && (
                      <span style={{ ...TYPE.caption, color:T.muted, display:"inline-flex", alignItems:"center", gap:5 }}>
                        <RefreshCw size={11} className="rev-spin" /> Copying from the E-PDD portal
                      </span>
                    )}
                    {f?.status === "failed" && (
                      <span style={{ ...TYPE.caption, color:T.textOf(DATA.danger) }} title={f.error || ""}>
                        Could not copy: {f.error}
                      </span>
                    )}
                    {f?.status === "stored" && (
                      <div style={{ display:"flex", gap:6 }}>
                        {/* Word and Excel files only download in a browser tab, so they get Save alone. */}
                        {viewable(f) && <Button T={T} size="sm" variant="ghost" icon={ExternalLink} onClick={() => openFile(f, false)}>Open</Button>}
                        <Button T={T} size="sm" variant="ghost" icon={Download} onClick={() => openFile(f, true)}>Save</Button>
                      </div>
                    )}
                    {f?.status === "stored" && fileAiFor(f)}
                  </div>
                );
              })}
            </Surface>
          ))}
        </div>
      )}

      {tab === "history" && (
        <Surface T={T} pad={isCompact ? SP.md : SP.lg}>
          {row.detail_needed && !approvals.length ? (
            <div style={{ color:T.muted, fontSize:13 }}>Reading the approval history from the E-PDD portal…</div>
          ) : !approvals.length ? (
            <div style={{ color:T.muted, fontSize:13 }}>No approval steps yet.</div>
          ) : (
            <div style={{ position:"relative", paddingLeft:22 }}>
              <span aria-hidden="true" style={{ position:"absolute", left:6, top:6, bottom:6, width:2,
                background:T.border, borderRadius:2 }} />
              {approvals.map((a, i) => {
                const c = decisionColor(a.status);
                const Ic = a.kind === "update" ? PenLine : /reject|not approved/i.test(a.status || "") ? XCircle : CheckCircle2;
                return (
                  <div key={i} className="rev-row" style={{ animationDelay:`${Math.min(i, 10) * 40}ms`,
                    position:"relative", paddingBottom: i === approvals.length - 1 ? 0 : SP.lg }}>
                    <span aria-hidden="true" style={{ position:"absolute", left:-22, top:1, width:14, height:14,
                      borderRadius:"50%", background:T.surface, border:`2px solid ${c}`,
                      display:"flex", alignItems:"center", justifyContent:"center" }} />
                    <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
                      <Pill T={T} color={c}><Ic size={10} /> {a.status || "—"}</Pill>
                      <span style={{ fontSize:13, fontWeight:600, color:T.text }}>
                        {a.kind === "update" ? (a.updated_by ? `Updated by ${a.updated_by}` : "Record updated") : (a.name || "—")}
                      </span>
                      {a.role && <span style={{ ...TYPE.caption, color:T.muted }}>{a.role}</span>}
                      <span style={{ ...TYPE.caption, color:T.dim, marginLeft:"auto" }}>{a.when}</span>
                    </div>
                    {a.recommendation_cost != null && (
                      <div style={{ ...TYPE.caption, color:T.muted, marginTop:4 }}>
                        Recommended cost: PKR {fmtFull(a.recommendation_cost)}
                      </div>
                    )}
                    {(a.reason || a.update_reason) && (
                      <div style={{ fontSize:12.5, color:T.textSoft, marginTop:6, lineHeight:1.6, whiteSpace:"pre-wrap",
                        padding:`${SP.sm}px ${SP.md}px`, borderRadius:R.sm, background:T.card2,
                        border:`1px solid ${T.border}`, overflowWrap:"anywhere" }}>
                        {a.reason || a.update_reason}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Surface>
      )}
    </div>
  );
}

// Phone card for one PDD in the list (wave 2: the table becomes cards under 640 px).
function PddCard({ T, r, review, isNew }) {
  const sc = statusColor(r.epdd_status, T);
  const waiting = r.queue === "manage";
  const nFiles = (r.pdd?.file_slots || []).filter(s => s.file).length;
  const vm = verdictMeta(review?.verdict);
  return (
    <div style={{ display:"flex", gap:SP.md, alignItems:"stretch" }}>
      <span aria-hidden="true" style={{ width:3, borderRadius:2, background: waiting ? BRAND.gold : sc, flexShrink:0 }} />
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ ...TYPE.mono, fontSize:10, color:T.dim }}>{r.pdd_number}</div>
        <div style={{ fontSize:13.5, color:T.text, fontWeight:600, lineHeight:1.35, overflowWrap:"anywhere" }}>{r.project_name}</div>
        <div style={{ ...TYPE.caption, color:T.muted, marginTop:3 }}>{r.campus || "No campus"} · {r.initiated_by || "—"} · {r.project_type || "—"}</div>
        <div style={{ ...TYPE.caption, color:T.dim, marginTop:3, display:"flex", gap:10, flexWrap:"wrap" }}>
          <span style={{ display:"inline-flex", alignItems:"center", gap:4 }}><Clock size={10} /> {fmtDateTime(r.received_at)}</span>
          <span style={{ display:"inline-flex", alignItems:"center", gap:4 }}><Paperclip size={10} /> {nFiles} file{nFiles === 1 ? "" : "s"}</span>
        </div>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap", alignItems:"center", marginTop:8 }}>
          {isNew && <Pill T={T} color={DATA.info} pulse>New</Pill>}
          {r.changed_at && <Pill T={T} color={DATA.warning}><PenLine size={10} /> Resubmitted</Pill>}
          <Pill T={T} color={vm.c}><vm.Icon size={10} /> {vm.label}</Pill>
          {waiting ? <Pill T={T} color={BRAND.gold} strong>Waiting on PMO</Pill> : <Pill T={T} color={sc}>{r.epdd_status || "—"}</Pill>}
          <span style={{ marginLeft:"auto", fontSize:12.5, fontWeight:700, color:T.text, whiteSpace:"nowrap" }}>{r.currency || "PKR"} {fmtM(r.grand_total)}</span>
        </div>
      </div>
    </div>
  );
}

/* ── Page ───────────────────────────────────────────────────────────────── */
const LIST_COLS = "id,pdd_number,project_name,campus,initiated_by,initiated_by_designation,su_head,project_type,"
  + "cost_center,grand_total,estimated_total,currency,start_date,finish_date,received_at,epdd_status,queue,epdd_url,"
  + "is_history,seen_at,changed_at,first_seen_at,detail_needed,approvals,pdd,linked_project_id,link_source";

export function PmoReviewPage({ T, session, supa, isCompact, onSeenChange, initialOpenId, onInitialOpened, renderCreateProject }) {
  useReviewStyles();
  const [rows, setRows]   = useState(null);
  const [files, setFiles] = useState([]);
  const [reviews, setReviews] = useState({});      // pdd_id -> latest code review
  const [aiReviews, setAiReviews] = useState({});  // pdd_id -> latest AI reading
  const [lastRun, setLastRun] = useState(null);
  const [err, setErr]     = useState(null);
  const [q, setQ]         = useState("");
  const [view, setView]   = useState(null);          // waiting | new | all | decided
  const [campus, setCampus] = useState("");
  const [openId, setOpenId] = useState(null);
  const [hover, setHover] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState(null), runSeen = useRef(null), had = useRef(null);
  const saySync = (text) => setSyncMsg({ text, run: runSeen.current });     // what "Check now" said holds until the next reading
  const pageRef = useRef(null);
  // When the server last said that Claude is unavailable; a later reading by Claude ends it.
  const [offAt, setOffAt] = useState(0), claudeOff = offAt > 0 && !Object.values(aiReviews).some(a => /claude/i.test(a.model) && Date.parse(a.created_at) > offAt);
  const noteOff = () => setOffAt(Date.now());

  // Two kinds of row: the code review ("rules-N", sets the result) and the model's reading ("ai-N:<model>", guidance only). Of each PDD the
  // newest of both is shown: which ones these are, a short list of all says (every change adds a row), and only those are fetched whole.
  const isAi = (x) => /^ai-/.test(x.model || "");
  const newestReviews = useCallback(async () => {
    const ids = new Map();
    for (const x of await wholeList(supa, session, "/rest/v1/epdd_reviews?select=id,pdd_id,status,model&status=in.(done,failed)&order=created_at.desc,id.desc")) {
      const k = `${isAi(x) ? "ai" : "code"} ${x.pdd_id}`;
      if ((isAi(x) || x.status === "done") && !ids.has(k)) ids.set(k, x.id);
    }
    return ids.size ? await supa(`/rest/v1/epdd_reviews?select=pdd_id,status,verdict,summary,checks,created_at,model&id=in.(${[...ids.values()].join(",")})`, {}, session.access_token) : [];
  }, [supa, session]); // eslint-disable-line react-hooks/exhaustive-deps

  const askNews = useCallback(async () => (window.__PMO_SIM__ ? "" : JSON.stringify(await Promise.all(NEWS.map((p) => supa(p, {}, session.access_token))))), [supa, session]);
  const load = useCallback(async () => {
    try {
      const news = await askNews();             // before the lists, so nothing that comes in meanwhile is missed
      const [r, f, runs, rv] = await Promise.all([
        supa(`/rest/v1/epdd_pdds?select=${LIST_COLS}&queue=neq.removed&order=received_at.desc.nullslast`, {}, session.access_token),
        wholeList(supa, session, "/rest/v1/epdd_files?select=id,pdd_id,category,title,file_name,storage_path,size_bytes,mime,status,error,fetched_at&order=id"),
        supa(LAST_RUN, {}, session.access_token),
        newestReviews().catch(() => []),
      ]);
      const latest = {}, latestAi = {};
      for (const x of rv) (isAi(x) ? latestAi : latest)[x.pdd_id] = x;
      setReviews(latest);
      setAiReviews(latestAi);
      setRows(Array.isArray(r) ? r : []);
      setFiles(Array.isArray(f) ? f : []);
      const run = Array.isArray(runs) ? runs[0] || null : null;
      runSeen.current = run?.started_at ?? null; setLastRun(run);
      had.current = news;
      setErr(null);
      return Array.isArray(r) ? r : [];
    } catch (e) { setErr(e.message); setRows(x => x || []); return null; }
  }, [supa, session, askNews, newestReviews]);

  useEffect(() => { load(); }, [load]);
  // The page follows what comes in without a reload: once a minute a few small questions, and everything else, some 2 MB, only when
  // something came. A reading that brought nothing only moves the words.
  useFollow(async () => {
    const [run, news] = await Promise.all([supa(LAST_RUN, {}, session.access_token), askNews()]);
    setLastRun(run?.[0] || null);                     // "read 12 min ago" goes on counting
    return !!err || had.current !== news;
  }, load);

  // First visit: open on the PDDs waiting for the PMO if there are any.
  useEffect(() => {
    if (!rows || view) return;
    setView(rows.some(r => r.queue === "manage") ? "waiting" : "all");
  }, [rows, view]);

  // Opened from a notification link (?review=<id>): go straight to that PDD once.
  useEffect(() => {
    if (!rows || !initialOpenId) return;
    const r = rows.find(x => x.id === initialOpenId);
    if (r) open(r);
    onInitialOpened?.();
    const u = new URL(window.location.href);
    if (u.searchParams.has("review")) { u.searchParams.delete("review"); window.history.replaceState({}, "", u.pathname + u.search + u.hash); }
  }, [rows, initialOpenId]);   // eslint-disable-line react-hooks/exhaustive-deps

  const openRow = useMemo(() => (rows || []).find(r => r.id === openId) || null, [rows, openId]);
  useEffect(() => { pageRef.current?.scrollTo?.({ top:0 }); }, [openId]);

  // Opening a PDD marks it seen for the sidebar badge.
  const open = async (r) => {
    setOpenId(r.id);
    if (r.seen_at || !canEditPmo(session)) return;   // the Head PMO's visits do not mark PDDs seen
    try {
      await supa(`/rest/v1/epdd_pdds?id=eq.${r.id}`, { method:"PATCH", headers:{ Prefer:"return=minimal" },
        body: JSON.stringify({ seen_at: new Date().toISOString(), seen_by: session.user_id }) }, session.access_token);
      setRows(rs => rs.map(x => x.id === r.id ? { ...x, seen_at: new Date().toISOString() } : x));
      onSeenChange?.();
    } catch { /* the badge simply stays until next time */ }
  };

  const syncNow = async () => {
    setSyncing(true); setSyncMsg(null);
    try {
      // E-PDD itself is read by PMO Sync in the PMO's Chrome: now, if that is this browser. Then what has come in is worked on
      // (attachments, checks), instead of within 5 minutes.
      const before = rows && !err ? new Map(rows.map(r => [r.id, isNew(r)])) : null, here = await readNow("epdd");
      const sync = await supa(EPDD_SYNC, { method:"POST", body:"{}" }, session.access_token).catch(() => null);
      if (sync?.claude_unavailable) noteOff();
      const now = await load(), n = before && now ? now.filter(r => isNew(r) && !before.get(r.id)).length : 0, found = n ? `${n} new PDD${n === 1 ? "" : "s"}` : "";
      const said = !here || here.state === "key" && !canEditPmo(session) ? `${found && `${found}. `}E-PDD is read every 30 minutes by PMO Sync in the PMO's own Chrome, and this browser does not have it${sync?.last_reading ? `. Last read ${ago(sync.last_reading)}` : ""}.`
        : here.state === "key" ? "PMO Sync is in this browser, but it is not linked with the PMO Portal. Click its icon at the top of Chrome and press Sign in."
        : here.state === "ok" ? (found ? `${found} found.` : before ? "Up to date. No new PDDs." : "E-PDD was read.")
        : here.state === "signin" ? `${here.message || "You are signed out of E-PDD. Sign in to it."} The rest happens by itself.`
        : here.message || "E-PDD could not be read. It is tried again by itself.";
      saySync(now && `${said}${sync ? "" : " Its checks could not run just now; they are tried again every 5 minutes."}`);
      onSeenChange?.();
    } catch (e) { saySync(e.message); }
    setSyncing(false);
  };

  const campuses = useMemo(() => [...new Set((rows || []).map(r => r.campus).filter(Boolean))].sort(), [rows]);
  const isNew = (r) => !r.is_history && !r.seen_at;

  const counts = useMemo(() => {
    const src = rows || [];
    return {
      waiting: src.filter(r => r.queue === "manage").length,
      unseen: src.filter(isNew).length,
      total: src.length,
      notApproved: src.filter(r => /not approved/i.test(r.epdd_status || "")).length,
      // Rupees only: a few PDDs are priced in USD and cannot be added to these.
      value: src.filter(r => r.queue === "manage" && (r.currency || "PKR") === "PKR")
                .reduce((s, r) => s + (parseFloat(r.grand_total) || 0), 0),
    };
  }, [rows]);

  // Ready vs Needs changes among the PDDs waiting on the PMO (for the Waiting card's meter).
  const waitingSplit = useMemo(() => {
    const w = (rows || []).filter(r => r.queue === "manage");
    const needs = w.filter(r => reviews[r.id]?.verdict === "needs_changes").length;
    const ready = w.filter(r => reviews[r.id] && reviews[r.id].verdict !== "needs_changes").length;
    return { needs, ready };
  }, [rows, reviews]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (rows || []).filter(r =>
      (view === "waiting" ? r.queue === "manage"
        : view === "new" ? isNew(r)
        : view === "decided" ? r.queue !== "manage"
        : view === "needs" ? reviews[r.id]?.verdict === "needs_changes"
        : true) &&
      (!campus || r.campus === campus) &&
      (!needle || `${r.pdd_number || ""} ${r.project_name || ""} ${r.initiated_by || ""} ${r.cost_center || ""}`
        .toLowerCase().includes(needle)));
  }, [rows, q, view, campus, reviews]);

  const filesFor = useCallback((id) => files.filter(f => f.pdd_id === id), [files]);

  if (rows === null) return <div style={{ padding:SP.xxl, color:T.muted, fontSize:13 }}>Loading PDDs…</div>;

  // Every 30 minutes while the PMO's Chrome is open and signed in to E-PDD; longer than 75 minutes means it is not.
  const readAt = lastRun?.finished_at || lastRun?.started_at, HOW = "PMO Sync reads E-PDD every 30 minutes while the PMO's Chrome is open and signed in to E-PDD.";
  const health = !lastRun ? { c:T.muted, t:"E-PDD has not been read yet", tip:HOW }
    : lastRun.ok === false ? { c:DATA.danger, t:`${lastRun.trigger === "checks" ? "New PDDs could not be checked" : "E-PDD could not be read"} ${ago(readAt)}`, tip:lastRun.error || HOW }
    : { c:Date.now() - Date.parse(readAt) > 75 * 60_000 ? DATA.warning : DATA.positive, t:`E-PDD read ${ago(readAt)}`, tip:HOW };

  return (
    <div ref={pageRef} className="pmo-scroll" style={{ flex:1, overflow:"auto", background:T.pageFill }}>
      <div style={{ padding: isCompact ? SP.lg : `${SP.xl}px ${SP.xxl}px`, position:"relative" }}>
        <div aria-hidden="true" style={{ position:"absolute", inset:0, overflow:"hidden", pointerEvents:"none", zIndex:0 }}>
          <div className="rev-glow" style={{ position:"absolute", top:"-22%", right:"6%", width:520, height:520,
            borderRadius:"50%", background:`radial-gradient(circle, ${BRAND.gold}22 0%, transparent 68%)` }} />
          <div className="rev-glow" style={{ position:"absolute", bottom:"-28%", left:"4%", width:600, height:600,
            borderRadius:"50%", animationDelay:"-13s", background:`radial-gradient(circle, ${BRAND.blue}1F 0%, transparent 70%)` }} />
        </div>

        <div style={{ position:"relative", zIndex:1 }}>
          {openRow ? (
            <PddDetail T={T} session={session} supa={supa} row={openRow} files={filesFor(openRow.id)}
              review={reviews[openRow.id] || null} ai={aiReviews[openRow.id] || null}
              isCompact={isCompact} onBack={() => setOpenId(null)}
              onChanged={load} claudeOff={claudeOff} onClaudeOff={noteOff} renderCreateProject={renderCreateProject} />
          ) : (<>
            {/* Wave 2: one sentence for the queue; the four figures switch the list like the old cards did. */}
            <PageHero T={T} data-rev-hero kicker="PMO Review · E-PDD intake" icon={ClipboardCheck}
              title={counts.waiting
                ? `${counts.waiting} PDD${counts.waiting === 1 ? "" : "s"} waiting on the PMO · PKR ${fmtM(counts.value)}`
                : "Inbox zero: no PDDs waiting on the PMO"}
              sub={<span title={health.tip || ""}>
                <span className="rev-dot" style={{ display:"inline-block", width:7, height:7, borderRadius:"50%", background:health.c, marginRight:6, verticalAlign:"1px" }} />
                {health.t} · {counts.unseen} not opened yet · {counts.total} PDDs in all · {counts.notApproved} not approved</span>}
              actions={canWork(session) && <GoldButton T={T} size="sm" icon={RefreshCw} onClick={syncNow} loading={syncing} disabled={syncing}>Check now</GoldButton>}
              kpis={[
                { label:"Waiting on PMO", value:String(counts.waiting), sub:`in Manage PMO Form${waitingSplit.needs ? ` · ${waitingSplit.needs} need${waitingSplit.needs === 1 ? "s" : ""} changes` : ""}`, icon:Inbox, color:BRAND.gold, "data-tour":"rev-waiting",
                  meter: counts.waiting ? [{ v:waitingSplit.ready / counts.waiting, c:DATA.positive }, { v:waitingSplit.needs / counts.waiting, c:DATA.danger }] : 0,
                  onClick:() => setView("waiting"), selected:view === "waiting" },
                { label:"Not opened yet", value:String(counts.unseen), sub:"new since intake began", icon:ClipboardCheck, color:DATA.info,
                  meter: counts.total ? counts.unseen / counts.total : 0, onClick:() => setView("new"), selected:view === "new" },
                { label:"Value waiting", value:`PKR ${fmtM(counts.value)}`, sub:"grand total of waiting PDDs", icon:Banknote, color:DATA.positive,
                  onClick:() => setView("waiting") },
                { label:"All PDDs", value:String(counts.total), sub:`${counts.notApproved} not approved`, icon:ListTree, color:BRAND.blueBright, "data-tour":"rev-all",
                  meter: counts.total ? [{ v:counts.waiting / counts.total, c:BRAND.gold }, { v:counts.notApproved / counts.total, c:DATA.danger }] : 0,
                  onClick:() => setView("all"), selected:view === "all" },
              ]} />

            <div style={{ display:"flex", gap:SP.sm, flexWrap:"wrap", alignItems:"center", margin:`${SP.lg}px 0 ${SP.md}px` }}>
              <Input T={T} icon={Search} value={q} onChange={e => setQ(e.target.value)} onClear={() => setQ("")}
                placeholder="Search PDD number, project, initiator…" style={{ flex:"0 1 300px", minWidth:160 }} />
              <Select T={T} value={view || "all"} onChange={e => setView(e.target.value)}>
                <option value="waiting">Waiting on PMO</option>
                <option value="new">Not opened yet</option>
                <option value="needs">Needs changes</option>
                <option value="decided">Already processed</option>
                <option value="all">All PDDs</option>
              </Select>
              <Select T={T} value={campus} onChange={e => setCampus(e.target.value)}>
                <option value="">All campuses</option>
                {campuses.map(c => <option key={c} value={c}>{c}</option>)}
              </Select>
              <span style={{ marginLeft:"auto", ...TYPE.caption, color:T.muted }}>{list.length} PDD{list.length === 1 ? "" : "s"} shown</span>
            </div>
            {syncMsg?.text && syncMsg.run === (lastRun?.started_at ?? null) && <div style={{ ...TYPE.caption, color:T.muted, marginBottom:SP.md }}>{syncMsg.text}</div>}
            {lastRun?.ok === false && lastRun.error && <div style={{ ...TYPE.caption, color:T.muted, marginBottom:SP.md }}>{lastRun.error}</div>}
            {err && <div style={{ fontSize:12.5, color:T.textOf(DATA.danger), marginBottom:SP.md }}>{err}</div>}

            {list.length === 0 ? (
              <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:R.lg }}>
                {view === "waiting" && !q && !campus ? (
                  <EmptyState T={T} icon={CheckCircle2} tone={T.positive} title="Inbox zero"
                    message="No PDDs are waiting in Manage PMO Form. E-PDD is read every 30 minutes; a new PDD appears here by itself with its details and files."
                    action={<Button T={T} variant="ghost" icon={ListTree} onClick={() => setView("all")}>See all PDDs</Button>} />
                ) : view === "waiting" ? (
                  <EmptyState T={T} icon={Inbox} tone={T.info} title="No waiting PDDs match"
                    message="No PDD waiting on the PMO matches this search or campus."
                    action={<Button T={T} variant="ghost" onClick={() => { setQ(""); setCampus(""); }}>Clear filters</Button>} />
                ) : (
                  <EmptyState T={T} icon={Search} tone={T.info} title="Nothing matches these filters"
                    message="Try another view, campus or search word."
                    action={(q || campus) ? <Button T={T} variant="ghost" onClick={() => { setQ(""); setCampus(""); }}>Clear filters</Button> : null} />
                )}
              </div>
            ) : (
              <DataTable T={T} data-list="pdds" rows={list} rowKey={(r) => r.id} onRowClick={(r) => open(r)} minWidth={880}
                style={{ border:`1px solid ${T.border}`, boxShadow:T.shadow }}
                rowProps={(r) => ({ "data-pdd": r.pdd_number || r.id })}
                card={(r) => <PddCard T={T} r={r} review={reviews[r.id]} isNew={isNew(r)} />}
                columns={[
                  { key:"pdd", label:"PDD", render:(r) => (
                    <div style={{ display:"flex", gap:10, alignItems:"stretch", minWidth:0 }}>
                      <span aria-hidden="true" style={{ width:3, borderRadius:2, flexShrink:0, background: r.queue === "manage" ? BRAND.gold : statusColor(r.epdd_status, T) }} />
                      <NameCell T={T} code={r.pdd_number} name={r.project_name}
                        sub={[r.campus || "No campus", r.initiated_by, r.project_type].filter(Boolean).join(" · ")}>
                        {(isNew(r) || r.changed_at) && <div style={{ display:"flex", gap:6, marginTop:4, flexWrap:"wrap" }}>
                          {isNew(r) && <Pill T={T} color={DATA.info} pulse>New</Pill>}
                          {r.changed_at && <Pill T={T} color={DATA.warning}><PenLine size={10} /> Resubmitted</Pill>}
                        </div>}
                      </NameCell>
                    </div>) },
                  { key:"recv", label:"Received", width:150, render:(r) => {
                    const nFiles = (r.pdd?.file_slots || []).filter(sl => sl.file).length;
                    return <div style={{ ...TYPE.caption, color:T.muted, lineHeight:1.5 }}>
                      <div style={{ color:T.textSoft, whiteSpace:"nowrap" }}>{fmtDateTime(r.received_at)}</div>
                      {r.pdd && <div style={{ display:"inline-flex", alignItems:"center", gap:4 }}><Paperclip size={10} /> {nFiles} file{nFiles === 1 ? "" : "s"}</div>}
                    </div>; } },
                  { key:"sched", label:"Schedule", width:170, render:(r) => r.start_date
                    ? <span style={{ ...TYPE.caption, color:T.textSoft, whiteSpace:"nowrap" }}>{fmtDate(r.start_date)} → {fmtDate(r.finish_date)}</span>
                    : <span style={{ ...TYPE.caption, color:T.dim }}>—</span> },
                  { key:"review", label:"Review", width:150, render:(r) => { const vm = verdictMeta(reviews[r.id]?.verdict);
                    return <Pill T={T} color={vm.c}><vm.Icon size={10} /> {vm.label}</Pill>; } },
                  { key:"status", label:"E-PDD status", width:150, render:(r) => r.queue === "manage"
                    ? <Pill T={T} color={BRAND.gold} strong>Waiting on PMO</Pill>
                    : <Pill T={T} color={statusColor(r.epdd_status, T)} style={{ whiteSpace:"normal" }}>{r.epdd_status || "—"}</Pill> },
                  { key:"value", label:"Grand total", width:120, align:"right", nowrap:true, render:(r) => (
                    <span style={{ fontWeight:700, color:T.text, fontVariantNumeric:"tabular-nums" }}>{r.currency || "PKR"} {fmtM(r.grand_total)}</span>) },
                ]} />
            )}
          </>)}
        </div>
      </div>
    </div>
  );
}
