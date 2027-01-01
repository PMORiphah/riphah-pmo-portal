// Super AI (preview only): the AI Studio page (nav id "aistudio", Administration, PMO and Head PMO).
// Hero (spend from ai_usage, readings coverage, briefs, open suggestions), the suggestions inbox
// (Risks / PDD second readings / Data quality, campus filter, Accept / Dismiss for the PMO), the readings
// explorer (document_readings + media_readings) and the cost chart (per day, per job).
// Reads with the user's token (RLS: ai_suggestions and ai_usage are PMO / Head PMO only). Head PMO: view only.
// Round 2 (22 Dec 2026): Money checks, Price checks, Past follow-ups and Lessons in the inbox, the Assistant test
// view, and E-PDD file readings / inventory names in the readings explorer (StudioMore.jsx).
// 1 Jan 2027: the daily check on top (DailyCheck.jsx), and confirmed papers that Claude reads differently (Paper checks).
import { useState, useEffect, useMemo, useCallback } from "react";
import { Sparkles, ShieldAlert, ClipboardCheck, Database, FileText, Image as ImageIcon, Coins, BookOpen,
  Inbox, Search, FolderOpen, RefreshCw, ChevronDown, Camera, Video, Play } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { TYPE, SP, R, FONT } from "../theme.js";
import { Button, Input, Select } from "../ui.jsx";
import { canEditPmo } from "../headView.js";
import { PageHero, HeroSwitch, SectionHead, ChartCard, hueText, toast } from "../ds.jsx";
import { ChartTooltip } from "../charts.jsx";
import { AiSuggestion, AiThinking, AiEmpty, AiBadge, AiStatePill, SourceChip, aiTokens, aiStamp } from "../aikit.jsx";
import { bodyOf, loadAttachments, openAttachment, attachmentUrl } from "./aiData.js";
import { PddChecks, groupChecks } from "./PddSecondReading.jsx";
import { riskPayload, RiskDetail, LEVEL, SEV_TONE } from "./riskAi.jsx";
import { DailyCheck } from "./DailyCheck.jsx";
import { MORE_KINDS, MoreSuggestionRow, AssistantTest, EpddReadings, InventoryNames, lessonPayload, getAll } from "./StudioMore.jsx";

const fmtUsd = (v) => "$" + (Number(v) || 0).toFixed((Number(v) || 0) >= 100 ? 0 : 2);
const pct = (a, b) => b ? Math.round((a / b) * 100) : 0;
const isVideo = (r, att) => /^video\//i.test(att?.mime_type || "") || /\.(mp4|mov|webm|m4v|3gp|avi|mkv)$/i.test(r?.file_name || att?.file_name || "");
const cap1 = (x) => String(x || "").replace(/[-_]+/g, " ").trim().replace(/^./, c => c.toUpperCase());
const SHORT = { risk:"Risks", pdd_review:"PDDs", data_quality:"Data",
  ...Object.fromEntries(Object.entries(MORE_KINDS).map(([k, m]) => [k, m.short])) };
const KIND_META = {
  risk:         { label:"Risks", one:"Suggested risk", Icon:ShieldAlert },
  pdd_review:   { label:"PDD second readings", tab:"PDD readings", one:"PDD second reading", Icon:ClipboardCheck },
  data_quality: { label:"Data quality", one:"Data check", Icon:Database },
  ...MORE_KINDS,
};

/** Accept a risk suggestion: add a project_risks row from its body, then mark the suggestion accepted.
 *  Returns the new risk id (for Undo). */
export async function acceptRiskSuggestion(supa, session, s) {
  const rows = await supa("/rest/v1/project_risks", { method:"POST", headers:{ Prefer:"return=representation" },
    body: JSON.stringify(riskPayload(bodyOf(s), s, s.project_id, session)) }, session.access_token);
  const riskId = Array.isArray(rows) && rows[0] ? rows[0].id : null;
  try { await decide(supa, session, s, "accepted"); }
  catch (e) {   // the suggestion could not be marked: take the new risk out again so it is never added twice
    if (riskId) await supa(`/rest/v1/project_risks?id=eq.${riskId}`, { method:"DELETE" }, session.access_token).catch(() => {});
    throw e;
  }
  return riskId;
}
/** Accept a lesson draft of a current project: add a lessons_learned row (the Lessons form's own columns), then
 *  mark the suggestion accepted. Returns the new lesson id (for Undo). Past projects have no lessons_learned link. */
export async function acceptLessonSuggestion(supa, session, s) {
  if (!s.project_id) throw new Error("Lessons learned holds current projects only");
  const rows = await supa("/rest/v1/lessons_learned", { method:"POST", headers:{ Prefer:"return=representation" },
    body: JSON.stringify(lessonPayload(bodyOf(s), s, session)) }, session.access_token);
  const lessonId = Array.isArray(rows) && rows[0] ? rows[0].id : null;
  try { await decide(supa, session, s, "accepted"); }
  catch (e) {
    if (lessonId) await supa(`/rest/v1/lessons_learned?id=eq.${lessonId}`, { method:"DELETE" }, session.access_token).catch(() => {});
    throw e;
  }
  return lessonId;
}
export async function decide(supa, session, s, status) {
  const patch = status === "open" ? { status, decided_by:null, decided_at:null }
    : { status, decided_by:session.user_id, decided_at:new Date().toISOString() };
  await supa(`/rest/v1/ai_suggestions?id=eq.${s.id}`, { method:"PATCH", body:JSON.stringify(patch) }, session.access_token);
  return patch;
}

const get = (supa, t, path) => supa(path, {}, t).then(r => Array.isArray(r) ? r : []).catch(() => null);

export function AiStudioPage({ T, session, supa, isCompact, onOpenProject, onOpenPast, onCountChange }) {
  const t = session?.access_token;
  const canAct = canEditPmo(session);
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [view, setView] = useState("studio");   // studio | test
  const load = useCallback(async () => {
    setErr(null); setStartedAt(Date.now());
    const [usage, sugg, docs, media, briefs, projects, past, atts, pdds, tests] = await Promise.all([
      getAll(supa, t, "/rest/v1/ai_usage?select=job,model,cost_usd,ok,at&order=at.asc,id.asc", 20),
      getAll(supa, t, "/rest/v1/ai_suggestions?select=id,kind,project_id,past_project_id,ref_id,title,body,status,decided_by,decided_at,model,created_at&order=created_at.desc", 6),
      get(supa, t, "/rest/v1/document_readings?select=id,attachment_id,project_id,file_name,doc_type,title,summary,facts,pages,status,error,model,confirmed,created_at&order=created_at.desc&limit=3000"),
      get(supa, t, "/rest/v1/media_readings?select=id,attachment_id,project_id,file_name,caption,visible_work,stage_guess,tags,status,model,confirmed,created_at&order=created_at.desc&limit=5000"),
      get(supa, t, "/rest/v1/project_briefs?select=id,project_id,past_project_id,created_at&order=created_at.desc&limit=5000"),
      get(supa, t, "/rest/v1/projects?select=id,name,code,campus"),
      get(supa, t, "/rest/v1/past_projects?select=id,name,code,campus"),
      get(supa, t, "/rest/v1/project_attachments?select=id,kind"),
      get(supa, t, "/rest/v1/epdd_pdds?select=id,pdd_number,project_name,campus"),
      // the score on the switch (after a retest when one ran); the rest loads with the tab
      get(supa, t, "/rest/v1/ai_test_runs?select=qno,verdict,retest_verdict&limit=1000").then(r => r || get(supa, t, "/rest/v1/ai_test_runs?select=qno,verdict&limit=1000")),
    ]);
    if (!usage && !sugg && !docs) { setErr("AI Studio could not load right now."); return; }
    setD({ usage:usage || [], sugg:sugg || [], docs:docs || [], media:media || [], briefs:briefs || [],
      projects:projects || [], past:past || [], atts:atts || [], pdds:pdds || [], tests:tests || [] });
  }, [supa, t]);
  useEffect(() => { load(); }, [load]);

  const projById = useMemo(() => Object.fromEntries((d?.projects || []).map(p => [p.id, p])), [d]);
  const pastById = useMemo(() => Object.fromEntries((d?.past || []).map(p => [p.id, p])), [d]);
  const pddById = useMemo(() => Object.fromEntries((d?.pdds || []).map(p => [String(p.id), p])), [d]);

  // Local decisions (so the inbox updates without a reload).
  const [decided, setDecided] = useState({});   // id → {status, riskId}
  const statusOf = (s) => decided[s.id]?.status || s.status;
  const openCount = (d?.sugg || []).filter(s => statusOf(s) === "open").length;
  // Keep the sidebar badge in step with the inbox (PMO only; the Head PMO has no badge).
  useEffect(() => { if (d && canAct) onCountChange?.(openCount); }, [d, openCount]); // eslint-disable-line

  if (err) return (
    <div className="pmo-scroll" style={{ flex:1, overflow:"auto", padding: isCompact ? SP.md : SP.xl }}>
      <AiEmpty T={T} title="AI Studio is not available right now" message={err}
        action={<Button T={T} size="sm" variant="ghost" icon={RefreshCw} onClick={load}>Try again</Button>} />
    </div>
  );
  if (!d) return (
    <div className="pmo-scroll" style={{ flex:1, overflow:"auto", padding: isCompact ? SP.md : SP.xl }}>
      <AiThinking T={T} label="Opening AI Studio" startedAt={startedAt} lines={4} data-ai-studio-loading="" />
    </div>
  );

  // ── Figures for the hero ──
  const spend = d.usage.reduce((a, u) => a + (Number(u.cost_usd) || 0), 0);
  const byJob = {};
  d.usage.forEach(u => { const j = jobName(u.job); byJob[j] = (byJob[j] || 0) + (Number(u.cost_usd) || 0); });
  const jobs = Object.entries(byJob).sort((a, b) => b[1] - a[1]);
  const docsRead = d.docs.filter(r => r.status === "read").length;
  const docsTotal = Math.max(d.atts.filter(a => a.kind === "document").length, d.docs.length);
  const photosRead = d.media.filter(r => r.status === "read").length;
  const photosTotal = Math.max(d.atts.filter(a => a.kind === "site_visit").length, d.media.length);
  const briefsCur = new Set(d.briefs.filter(b => b.project_id).map(b => b.project_id)).size;
  const briefsPast = new Set(d.briefs.filter(b => b.past_project_id).map(b => b.past_project_id)).size;
  const openBy = (k) => d.sugg.filter(s => s.kind === k && statusOf(s) === "open").length;

  // The three kinds with most waiting, for the Open suggestions card.
  const topOpen = Object.keys(KIND_META).map(k => [k, openBy(k)]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
  const openSub = topOpen.length ? topOpen.slice(0, 3).map(([k, n]) => `${n} ${SHORT[k].toLowerCase()}`).join(" · ")
    + (topOpen.length > 3 ? ` · +${topOpen.slice(3).reduce((a, [, n]) => a + n, 0)} more` : "") : "Nothing waiting";
  const testN = d.tests.length, testOk = d.tests.filter(r => (r.retest_verdict || r.verdict) === "correct").length;
  const kpis = [
    { label:"Spend so far", value:fmtUsd(spend), sub: jobs.length ? `${jobs.length} jobs · ${d.usage.length} calls` : "No calls logged yet",
      icon:Coins, color:T.gold, countUp:false, "data-ai-kpi":"spend" },
    { label:"Documents read", value:`${docsRead} / ${docsTotal}`, sub:`${pct(docsRead, docsTotal)}% of project documents`,
      icon:FileText, color:T.blueBright, meter: docsTotal ? docsRead / docsTotal : 0, countUp:false, "data-ai-kpi": "docs" },
    { label:"Photos captioned", value:`${photosRead} / ${photosTotal}`, sub:`${pct(photosRead, photosTotal)}% of site-visit photos`,
      icon:Camera, color:T.positive, meter: photosTotal ? photosRead / photosTotal : 0, countUp:false, "data-ai-kpi":"photos" },
    { label:"Open suggestions", value:String(openCount), sub:openSub,
      icon:Inbox, color:T.violet || T.blue, countUp:false, "data-ai-kpi": "open" },
  ].slice(window.__PMO_SIM__ ? 1 : 0);   // the Simulation has not read what the calls cost
  const title = openCount
    ? `${openCount} suggestion${openCount === 1 ? "" : "s"} waiting, ${docsRead} of ${docsTotal} documents read`
    : `Inbox clear, ${docsRead} of ${docsTotal} documents read`;
  const sub = [`Briefs: ${briefsCur} current · ${briefsPast} past projects`,
    jobs.slice(0, 3).map(([j, v]) => `${j} ${fmtUsd(v)}`).join(" · ")].filter(Boolean).join("  ·  ");

  return (
    <div className="pmo-scroll" data-ai-studio="" style={{ flex:1, minHeight:0, overflow:"auto", background:T.pageFill }}>
     <div style={{ padding: isCompact ? SP.md : `${SP.xl}px ${SP.xxl}px`, display:"flex", flexDirection:"column", gap: isCompact ? SP.lg : SP.xl }}>
      <PageHero T={T} kicker="AI Studio · Claude" icon={Sparkles} title={title} sub={sub} kpis={kpis}
        switches={<HeroSwitch T={T} value={view} onChange={setView} data-ai-studio-view=""
          items={[["studio", "Inbox & readings"], ["test", testN ? `Assistant test · ${pct(testOk, testN)}%` : "Assistant test"]]} />}
        actions={!canAct && <span style={{ ...TYPE.caption, color:"rgba(255,255,255,0.75)" }}>View only</span>} />
      {view === "test" ? <AssistantTest T={T} session={session} supa={supa} isCompact={isCompact} /> : <>
      {/* not in the Simulation: its copy of the data has no daily check */}
      {!window.__PMO_SIM__ && <DailyCheck T={T} session={session} supa={supa} isCompact={isCompact} canAct={canAct}
        onOpenProject={onOpenProject} onOpenPast={onOpenPast} onFinished={load} />}
      <Inbox_ T={T} session={session} supa={supa} isCompact={isCompact} canAct={canAct} sugg={d.sugg}
        projById={projById} pastById={pastById} pddById={pddById} statusOf={statusOf} decided={decided} setDecided={setDecided}
        onOpenProject={onOpenProject} onOpenPast={onOpenPast} />
      <Readings T={T} session={session} supa={supa} isCompact={isCompact} docs={d.docs} media={d.media}
        projById={projById} pddById={pddById} onOpenProject={onOpenProject} />
      {!window.__PMO_SIM__ && <CostChart T={T} usage={d.usage} isCompact={isCompact} total={spend} />}
      </>}
     </div>
    </div>
  );
}

// What each job in ai_usage is called. The same work has had several names: the one-time jobs of December ("docs"), the portal's buttons ("ui:draft"),
// and since 1 Jan 2027 the readings ("read:docs") and the helpers ("help:enhance"). "read:pdd" is a PDD's first reading, "read:pdds" and the old "pdd" the second.
const JOB_LABELS = { "read:form":"Readings asked for twice", "read:pdd":"PDD first readings", ask:"Assistant answers", briefing:"Assistant briefing", brief:"Project briefs", briefs:"Project briefs",
  draft:"Drafts", catchup:"Catch me up", search:"Smart search", docs:"Document readings", documents:"Document readings",
  document:"Document readings", doc:"Document readings", media:"Photo captions", photos:"Photo captions", photo:"Photo captions",
  risks:"Risk suggestions", risk:"Risk suggestions", pdd:"PDD second readings", pdd_review:"PDD second readings", pdds:"PDD second readings",
  readings:"Document readings", past_briefs:"Past project briefs", quality:"Data checks", quality_done:"Data checks", data_quality:"Data checks",
  epdd_files:"E-PDD file readings", assistant_test:"Assistant test", inventory:"Inventory names", inv_price:"Price checks", inv_price_done:"Price checks",
  names:"Inventory names", past_followup:"Past follow-ups", followups:"Past follow-ups", money_check:"Budget checks", money_check_done:"Budget checks", lesson:"Lesson drafts", lesson_done:"Lesson drafts",
  pcr:"PCR readings", charter:"Deliverables from charters", cs:"Comparative statements", release_email:"Release emails",
  enhance:"Enhance button", plan:"Assistant answers", answer:"Assistant answers", other:"Other" };
function jobName(job) {
  const j = String(job || "other").toLowerCase();
  const key = j.includes(":") ? j.slice(j.indexOf(":") + 1) : j;
  return JOB_LABELS[j] || JOB_LABELS[key] || JOB_LABELS[key.replace(/-/g, "_")] || cap1(key);
}

// ─── SUGGESTIONS INBOX ───────────────────────────────────────────────────────
function Inbox_({ T, session, supa, isCompact, canAct, sugg, projById, pastById, pddById, statusOf, decided, setDecided, onOpenProject, onOpenPast }) {
  const [kind, setKind] = useState("risk");
  const [show, setShow] = useState("open");
  const [campus, setCampus] = useState("");
  const [busy, setBusy] = useState(null);
  const [limit, setLimit] = useState(12);
  const campusOf = (s) => s.project_id ? projById[s.project_id]?.campus
    : s.past_project_id ? pastById[s.past_project_id]?.campus
    : s.kind === "pdd_review" ? pddById[String(s.ref_id)]?.campus : null;
  const ofKind = sugg.filter(s => s.kind === kind);
  const campuses = [...new Set(ofKind.map(campusOf).filter(Boolean))].sort();
  const list = ofKind.filter(s => (show === "open" ? statusOf(s) === "open" : statusOf(s) !== "open") && (!campus || campusOf(s) === campus));
  const countOpen = (k) => sugg.filter(s => s.kind === k && statusOf(s) === "open").length;
  useEffect(() => { setLimit(12); setCampus(""); }, [kind]);

  const act = async (s, what) => {
    setBusy(s.id);
    try {
      if (what === "accept" && s.kind === "risk") {
        const riskId = await acceptRiskSuggestion(supa, session, s);
        setDecided(m => ({ ...m, [s.id]: { status:"accepted", riskId } }));
        toast({ tone:"success", message:"Added to the project's risks", undo: () => act({ ...s, _riskId:riskId }, "undo") });
      } else if (what === "accept" && s.kind === "lesson") {
        const lessonId = await acceptLessonSuggestion(supa, session, s);
        setDecided(m => ({ ...m, [s.id]: { status:"accepted", lessonId } }));
        toast({ tone:"success", message:"Added to the project's lessons learned", undo: () => act({ ...s, _lessonId:lessonId }, "undo") });
      } else if (what === "undo") {
        const riskId = s._riskId || decided[s.id]?.riskId;
        const lessonId = s._lessonId || decided[s.id]?.lessonId;
        if (riskId) await supa(`/rest/v1/project_risks?id=eq.${riskId}`, { method:"DELETE" }, session.access_token);
        if (lessonId) await supa(`/rest/v1/lessons_learned?id=eq.${lessonId}`, { method:"DELETE" }, session.access_token);
        await decide(supa, session, s, "open");
        setDecided(m => ({ ...m, [s.id]: { status:"open" } }));
      } else {
        const status = what === "dismiss" ? "dismissed" : "accepted";
        await decide(supa, session, s, status);
        setDecided(m => ({ ...m, [s.id]: { status } }));
        if (what === "dismiss") toast({ tone:"info", message: s.kind === "paper_check" ? "The portal's figures stay" : "Suggestion dismissed", undo: () => act(s, "undo") });
        else if (MORE_KINDS[s.kind]) toast({ tone:"success", message: s.kind === "inventory_price" ? "Marked as asked" : s.kind === "money_check" ? "Marked as checked" : s.kind === "lesson" ? "Marked as used" : s.kind === "paper_check" ? "Marked as corrected" : "Marked as done",
          undo: () => act(s, "undo") });
      }
    } catch (_) { /* the portal's refusal toast says why */ }
    finally { setBusy(null); }
  };

  const projectChip = (s) => {
    const p = s.project_id ? projById[s.project_id] : null;
    const pp = s.past_project_id ? pastById[s.past_project_id] : null;
    if (p) return { name: p.name, page: p.code && p.code !== "-" ? p.code : undefined, icon: FolderOpen, onClick: () => onOpenProject?.(p.id) };
    if (pp) return { name: pp.name + " (past)", page: pp.code && pp.code !== "-" ? pp.code : undefined, icon: FolderOpen,
      onClick: onOpenPast ? () => onOpenPast(pp.id) : undefined };
    const pdd = s.kind === "pdd_review" ? pddById[String(s.ref_id)] : null;
    if (pdd) return { name: `${pdd.pdd_number || "PDD"} · ${pdd.project_name || ""}`, icon: ClipboardCheck };
    return null;
  };

  return (
    <section data-ai-inbox="" style={{ display:"flex", flexDirection:"column", gap:SP.md, minWidth:0 }}>
      <SectionHead T={T} icon={Inbox} title="Suggestions inbox" color={T.violet || T.blue}
        insight={canAct ? "The assistant proposes; you decide. Nothing changes until you accept." : "View only: the PMO accepts or dismisses suggestions."} />
      <div style={{ display:"flex", gap:SP.sm, flexWrap:"wrap", alignItems:"center" }}>
        {isCompact ? (   // seven kinds do not fit a phone row: a picker instead of the switch
          <div style={{ flex:"1 1 100%", minWidth:0 }} data-ai-inbox-picker="">
            <Select T={T} value={kind} onChange={(e) => setKind(e?.target ? e.target.value : e)} full>
              {Object.entries(KIND_META).map(([k, m]) => <option key={k} value={k}>{`${m.label} · ${countOpen(k)} open`}</option>)}
            </Select>
          </div>
        ) : <HeroSwitch T={T} onDark={false} value={kind} onChange={setKind} data-ai-inbox-tabs=""
          items={Object.entries(KIND_META).map(([k, m]) => [k, `${m.tab || m.label} · ${countOpen(k)}`])} />}
        <div style={{ display:"flex", gap:SP.sm, flexWrap:"wrap", alignItems:"center", marginLeft: isCompact ? 0 : "auto" }}>
          <HeroSwitch T={T} onDark={false} size="sm" value={show} onChange={setShow} items={[["open","Open"],["done","Decided"]]} />
          {campuses.length > 0 && (
            <Select T={T} size="sm" value={campus} onChange={(e) => setCampus(e?.target ? e.target.value : e)} active={!!campus}>
              <option value="">All campuses</option>
              {campuses.map(c => <option key={c} value={c}>{c}</option>)}
            </Select>
          )}
        </div>
      </div>
      {kind === "paper_check" && list.length > 0 && <div style={{ ...TYPE.bodySm, color:T.muted }}>Claude read these confirmed papers once more. Only what it reads differently is shown; the portal keeps its figures until you correct them.</div>}
      {list.length === 0 ? (
        <AiEmpty T={T} compact celebrate={show === "open"} data-ai-inbox-empty=""
          title={show === "open" ? "Nothing waiting here" : "Nothing decided yet"}
          message={show === "open" && kind === "paper_check" && !campus ? "Claude reads these papers the same way as the portal shows them." : show === "open" ? `No open ${KIND_META[kind].label.toLowerCase()}${campus ? " at " + campus : ""}.` : "Accepted and dismissed suggestions show here."} />
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {list.slice(0, limit).map(s => <SuggestionRow key={s.id} T={T} s={s} state={statusOf(s)} busy={busy === s.id}
            canAct={canAct} chip={projectChip(s)} onAct={act} onOpenPast={onOpenPast} isCompact={isCompact}
            onOpenFile={(f) => openAttachment(supa, session.access_token, f).catch(() => toast({ tone:"info", message:"This file could not be opened right now." }))}
            canUndo={!((s.kind === "risk" && statusOf(s) === "accepted" && !decided[s.id]?.riskId)
              || (s.kind === "lesson" && s.project_id && statusOf(s) === "accepted" && !decided[s.id]?.lessonId))} />)}
          {list.length > limit && <Button T={T} size="sm" variant="ghost" icon={ChevronDown} onClick={() => setLimit(l => l + 24)}
            style={{ alignSelf:"center" }}>Show more ({list.length - limit})</Button>}
        </div>
      )}
    </section>
  );
}

function SuggestionRow({ T, s, state, busy, canAct, chip, onAct, onOpenPast, onOpenFile, isCompact, canUndo = true }) {
  if (MORE_KINDS[s.kind]) return <MoreSuggestionRow T={T} s={s} state={state} busy={busy} canAct={canAct} chip={chip} onAct={onAct}
    onOpenPast={onOpenPast} onOpenFile={onOpenFile} isCompact={isCompact} canUndo={canUndo} />;
  return <SuggestionRow1 T={T} s={s} state={state} busy={busy} canAct={canAct} chip={chip} onAct={onAct} canUndo={canUndo} />;
}
function SuggestionRow1({ T, s, state, busy, canAct, chip, onAct, canUndo = true }) {
  const b = bodyOf(s);
  const [open, setOpen] = useState(false);
  const src = b.source ? (typeof b.source === "string" ? { name:b.source, icon:FileText } : { name:b.source.label || b.source.name || "Source", page:b.source.page, icon:FileText }) : null;
  const sources = [chip, src].filter(Boolean);
  const undo = canUndo ? () => onAct(s, "undo") : undefined;
  const line = (x, k) => x ? <span key={k} style={{ display:"block", marginTop: k ? 4 : 0 }}>{x}</span> : null;
  if (s.kind === "risk") {
    return <AiSuggestion T={T} kind={KIND_META.risk.one} icon={ShieldAlert} tone={SEV_TONE(T, LEVEL(b.probability), LEVEL(b.impact))}
      title={b.title || s.title} detail={<RiskDetail T={T} b={b} />}
      sources={sources} state={state} readOnly={!canAct} busy={busy} acceptLabel="Add to risks"
      onAccept={() => onAct(s, "accept")} onDismiss={() => onAct(s, "dismiss")} onUndo={undo} data-ai-kind="risk" />;
  }
  if (s.kind === "pdd_review") {
    const g = groupChecks(b);
    return (
      <div style={{ display:"flex", flexDirection:"column", gap:6, minWidth:0 }}>
        <AiSuggestion T={T} kind={KIND_META.pdd_review.one} icon={ClipboardCheck} tone={T.warning} title={s.title}
          detail={<>{line(b.summary, 0)}{line(`${g.warn.length} to look at · ${g.note.length} note${g.note.length === 1 ? "" : "s"} · ${g.ok.length} fine`, b.summary ? 1 : 0)}</>}
          sources={sources} state={state} readOnly={!canAct} busy={busy} acceptLabel="Mark read"
          onAccept={() => onAct(s, "read")} onDismiss={() => onAct(s, "dismiss")} onUndo={undo} data-ai-kind="pdd_review" />
        <button type="button" onClick={() => setOpen(v => !v)} className="pmo-focusable" aria-expanded={open}
          style={{ alignSelf:"flex-start", marginLeft:SP.lg, background:"none", border:"none", cursor:"pointer", color:T.muted,
            ...TYPE.caption, display:"inline-flex", alignItems:"center", gap:4 }}>
          <ChevronDown size={12} style={{ transform: open ? "rotate(180deg)" : "none" }} />{open ? "Hide the checks" : "Show the checks"}</button>
        {open && <div style={{ marginLeft:SP.lg, padding:SP.md, borderRadius:R.md, border:`1px solid ${T.border}`, background:T.surface }}>
          <PddChecks T={T} body={{ ...b, summary:undefined }} /></div>}
      </div>
    );
  }
  const from = b.from ?? b.current ?? b.old;
  const to = b.to ?? b.suggested ?? b.new;
  // ai-jobs writes {problem, evidence, fix, fields[], check}; older/other shapes {field, from, to, detail} still read.
  const field = (b.field || (Array.isArray(b.fields) && b.fields.length ? b.fields.join(", ") : "")).replace(/_/g, " ") || null;
  const ev = b.evidence && b.evidence !== s.title ? b.evidence : null;
  const detail = b.detail || b.description || b.why || ((ev || b.fix) ? <>{line(ev, 0)}{b.fix && <span style={{ display:"block", marginTop: ev ? 4 : 0 }}>
    <b style={{ color:T.textSoft || T.text }}>Fix: </b>{b.fix}</span>}</> : b.problem);
  return <AiSuggestion T={T} kind={field ? `Data check · ${field}` : KIND_META.data_quality.one} icon={Database} tone={T.blueBright || T.blue}
    title={s.title} detail={detail} from={from === undefined ? undefined : String(from ?? "")}
    to={to === undefined ? undefined : String(to)} sources={sources} state={state} readOnly={!canAct} busy={busy}
    acceptLabel="Mark fixed" onAccept={() => onAct(s, "fixed")} onDismiss={() => onAct(s, "dismiss")} onUndo={undo}
    data-ai-kind="data_quality" />;
}

// ─── READINGS EXPLORER ───────────────────────────────────────────────────────
function Readings({ T, session, supa, isCompact, docs, media, projById, pddById, onOpenProject }) {
  const [view, setView] = useState("docs");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(12);
  const [atts, setAtts] = useState({});
  const [thumbs, setThumbs] = useState({});
  useEffect(() => { setLimit(12); }, [view, q]);
  const norm = (x) => String(x || "").toLowerCase();
  const words = norm(q).split(/\s+/).filter(Boolean);
  const hay = (r) => norm([r.title, r.file_name, r.summary, r.doc_type, r.caption, r.visible_work, r.stage_guess,
    ...(Array.isArray(r.tags) ? r.tags : []), ...(Array.isArray(r.facts) ? r.facts.map(f => `${f.label} ${f.value}`) : []),
    projById[r.project_id]?.name, projById[r.project_id]?.code, projById[r.project_id]?.campus].join(" "));
  const extra = view === "epdd" || view === "inv";
  const rows = extra ? [] : (view === "docs" ? docs : media).filter(r => words.every(w => hay(r).includes(w)));
  const shown = rows.slice(0, limit);
  const shownKey = shown.map(r => r.attachment_id).join(",");

  // File rows for what is on screen (document links, photo thumbnails).
  useEffect(() => {
    const ids = shown.map(r => r.attachment_id).filter(id => id && !atts[id]);
    if (!ids.length) return;
    let alive = true;
    loadAttachments(supa, session.access_token, ids).then(m => { if (alive) setAtts(a => ({ ...a, ...m })); });
    return () => { alive = false; };
  }, [shownKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (view !== "photos") return;
    let alive = true;
    shown.forEach(r => {
      const att = atts[r.attachment_id];
      if (!att || thumbs[r.attachment_id] !== undefined) return;
      setThumbs(m => ({ ...m, [r.attachment_id]: null }));
      attachmentUrl(supa, session.access_token, att).then(u => { if (alive) setThumbs(m => ({ ...m, [r.attachment_id]: u || "" })); })
        .catch(() => { if (alive) setThumbs(m => ({ ...m, [r.attachment_id]: "" })); });
    });
    return () => { alive = false; };
  }, [view, shownKey, atts]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (r) => { const att = atts[r.attachment_id]; if (att) openAttachment(supa, session.access_token, att).catch(() => {}); };
  const projChip = (r) => { const p = projById[r.project_id]; return p ? { name:p.name, page: p.code && p.code !== "-" ? p.code : undefined, icon:FolderOpen,
    onClick: () => onOpenProject?.(p.id) } : null; };

  return (
    <section data-ai-readings="" style={{ display:"flex", flexDirection:"column", gap:SP.md, minWidth:0 }}>
      <SectionHead T={T} icon={BookOpen} title="Readings explorer" color={T.blueBright || T.blue}
        insight="What the assistant read in project documents, E-PDD attachments and SAP purchase lines, and saw in site-visit photos. AI readings are not checked." />
      <div style={{ display:"flex", gap:SP.sm, flexWrap:"wrap", alignItems:"center" }}>
        <HeroSwitch T={T} onDark={false} value={view} onChange={setView}
          items={[["docs", `Documents · ${docs.length}`], ["photos", `Photos · ${media.length}`], ["epdd", "E-PDD files"], ["inv", "Inventory names"]]} />
        <div style={{ flex: isCompact ? "1 1 100%" : "0 1 340px", marginLeft: isCompact ? 0 : "auto", minWidth:0 }}>
          <Input T={T} icon={Search} value={q} onChange={(e) => setQ(e?.target ? e.target.value : e)} onClear={() => setQ("")} full
            placeholder={view === "docs" || view === "epdd" ? "Search documents, facts, projects…" : view === "inv" ? "Search names, kinds, notes…" : "Search captions, tags, projects…"} data-ai-readings-search="" />
        </div>
      </div>
      {view === "epdd" ? <EpddReadings T={T} session={session} supa={supa} isCompact={isCompact} q={q} pddById={pddById || {}} DocCard={DocReading} />
      : view === "inv" ? <InventoryNames T={T} session={session} supa={supa} isCompact={isCompact} q={q} projById={projById} onOpenProject={onOpenProject} />
      : rows.length === 0 ? (
        <AiEmpty T={T} compact title={q ? "No reading matches" : "No readings yet"}
          message={q ? `Nothing read mentions “${q}”.` : "Readings appear here once the assistant has read the files."} />
      ) : view === "docs" ? (
        <div style={{ display:"grid", gap:SP.sm, gridTemplateColumns: isCompact ? "1fr" : "repeat(auto-fill, minmax(340px, 1fr))" }}>
          {shown.map((r, i) => <DocReading key={r.id} T={T} r={r} i={i} att={atts[r.attachment_id]} onOpen={() => open(r)} projChip={projChip(r)} />)}
        </div>
      ) : (
        <div style={{ display:"grid", gap:SP.sm, gridTemplateColumns: isCompact ? "repeat(2, minmax(0,1fr))" : "repeat(auto-fill, minmax(220px, 1fr))" }}>
          {shown.map((r, i) => <PhotoReading key={r.id} T={T} r={r} i={i} url={thumbs[r.attachment_id]} video={isVideo(r, atts[r.attachment_id])} onOpen={() => open(r)}
            projChip={projChip(r) && { ...projChip(r), page:undefined }} />)}
        </div>
      )}
      {rows.length > limit && <Button T={T} size="sm" variant="ghost" icon={ChevronDown} onClick={() => setLimit(l => l + 24)}
        style={{ alignSelf:"center" }}>Show more ({rows.length - limit})</Button>}
    </section>
  );
}

function DocReading({ T, r, i, att, onOpen, projChip, kicker }) {
  const a = aiTokens(T);
  const facts = Array.isArray(r.facts) ? r.facts.slice(0, 4) : [];
  const failed = r.status !== "read";
  return (
    <article data-ai-doc-reading="" className="ai-rise" style={{ animationDelay:`${Math.min(i, 10) * 40}ms`, minWidth:0,
      display:"flex", flexDirection:"column", gap:8, padding:SP.md, borderRadius:R.lg, color:T.text,
      border:"1px solid transparent", background:`${a.wash} padding-box, linear-gradient(${T.surface}, ${T.surface}) padding-box, ${a.edge} border-box` }}>
      <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
        <AiBadge T={T} live={false} />
        {(kicker || r.doc_type) && <span style={{ ...TYPE.label, color:T.muted }}>{[kicker, r.doc_type].filter(Boolean).join(" · ")}</span>}
        <span style={{ marginLeft:"auto" }}><AiStatePill T={T} state={failed ? "error" : r.confirmed ? "checked" : "unchecked"}
          label={failed ? (r.status === "skipped" ? "Skipped" : "Not read") : r.confirmed ? "Checked by PMO" : "AI · not checked"} /></span>
      </div>
      <div style={{ font:`600 14.5px/1.3 ${FONT.body}`, color:T.text, overflowWrap:"anywhere" }}>{r.title || r.file_name}</div>
      {failed ? <div style={{ ...TYPE.bodySm, color:T.muted }}>{r.error || "The assistant could not read this file."}</div>
        : r.summary && <div style={{ ...TYPE.bodySm, color:T.textSoft || T.text, display:"-webkit-box", WebkitLineClamp:3, WebkitBoxOrient:"vertical", overflow:"hidden" }}>{r.summary}</div>}
      {facts.length > 0 && <div style={{ display:"flex", flexWrap:"wrap", gap:5 }}>
        {facts.map((f, k) => <span key={k} title={f.page ? `Page ${f.page}` : undefined} style={{ ...TYPE.caption, padding:"2px 8px", borderRadius:R.pill,
          background:T.surfaceRaised || T.card2, border:`1px solid ${T.border}`, color:T.muted, maxWidth:"100%", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
          {f.label}: <b style={{ color:T.text, fontWeight:600 }}>{String(f.value)}</b></span>)}
      </div>}
      <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginTop:"auto", alignItems:"center" }}>
        <SourceChip T={T} name={r.file_name} page={r.pages ? `${r.pages} p.` : undefined} icon={FileText} onClick={att && onOpen ? onOpen : undefined}
          title={att ? "Open the document" : r.file_name} max={200} />
        {projChip && <SourceChip T={T} {...projChip} max={200} />}
        <span style={{ ...TYPE.caption, color:T.dim || T.muted, marginLeft:"auto" }}>{aiStamp(r.created_at)}</span>
      </div>
    </article>
  );
}

function PhotoReading({ T, r, i, url, video, onOpen, projChip }) {
  const light = T.mode === "light";
  return (
    <article data-ai-photo-reading="" className="ai-rise" style={{ animationDelay:`${Math.min(i, 10) * 40}ms`, minWidth:0,
      display:"flex", flexDirection:"column", borderRadius:R.lg, overflow:"hidden", background:T.surface, border:`1px solid ${T.border}`,
      boxShadow: light ? T.shadowSm : "none" }}>
      <button type="button" onClick={onOpen} className="pmo-focusable" aria-label={`Open the ${video ? "video" : "photo"} ${r.file_name}`}
        style={{ position:"relative", padding:0, border:"none", cursor:"pointer", aspectRatio:"4 / 3", background: light ? "#E9EEF6" : "rgba(255,255,255,0.04)", overflow:"hidden" }}>
        {url && video ? <video src={url + "#t=0.5"} preload="metadata" muted playsInline tabIndex={-1} aria-hidden="true"
            style={{ width:"100%", height:"100%", objectFit:"cover", display:"block", pointerEvents:"none", background:"#000" }} />
          : url ? <img src={url} alt="" loading="lazy" style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }} />
          : <span style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", color:T.muted }}>
              {url === "" ? (video ? <Video size={22} /> : <ImageIcon size={22} />) : <span className="ai-shim" style={{ position:"absolute", inset:0 }}><i /></span>}</span>}
        <span style={{ position:"absolute", left:8, top:8 }}><AiBadge T={T} onDark live={false} /></span>
        {video && <span data-ai-video="" style={{ position:"absolute", right:8, top:8, display:"inline-flex", alignItems:"center", gap:4, ...TYPE.caption,
          fontWeight:600, padding:"2px 8px 2px 6px", borderRadius:R.pill, background:"rgba(7,14,27,0.72)", color:"#fff" }}><Play size={11} fill="#fff" /> Video</span>}
        {r.stage_guess && <span style={{ position:"absolute", right:8, bottom:8, ...TYPE.caption, fontWeight:600, padding:"2px 8px", borderRadius:R.pill,
          background:"rgba(7,14,27,0.72)", color:"#fff" }}>{cap1(r.stage_guess)}</span>}
      </button>
      <div style={{ padding:SP.sm, display:"flex", flexDirection:"column", gap:5, minWidth:0 }}>
        <div style={{ ...TYPE.bodySm, color:T.text, display:"-webkit-box", WebkitLineClamp:3, WebkitBoxOrient:"vertical", overflow:"hidden" }}>
          {r.caption || r.visible_work || r.file_name}</div>
        {Array.isArray(r.tags) && r.tags.length > 0 && <div style={{ display:"flex", flexWrap:"wrap", gap:4 }}>
          {r.tags.slice(0, 4).map(tg => <span key={tg} style={{ ...TYPE.caption, fontSize:10.5, padding:"1px 7px", borderRadius:R.pill,
            color:hueText(T, T.violet || T.blue), background:`${T.violet || T.blue}${light ? "14" : "1F"}` }}>{tg}</span>)}
        </div>}
        {projChip && <SourceChip T={T} {...projChip} max={180} />}
      </div>
    </article>
  );
}

// ─── COST CHART ──────────────────────────────────────────────────────────────
function CostChart({ T, usage, isCompact, total }) {
  const { data, keys } = useMemo(() => {
    const tot = {};
    usage.forEach(u => { const j = jobName(u.job); tot[j] = (tot[j] || 0) + (Number(u.cost_usd) || 0); });
    const top = Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([j]) => j);
    const keys = Object.keys(tot).length > top.length ? [...top.filter(j => j !== "Other"), "Other"] : top;
    const days = {};
    usage.forEach(u => {
      const day = String(u.at || "").slice(0, 10); if (!day) return;
      const j = keys.includes(jobName(u.job)) ? jobName(u.job) : "Other";
      days[day] = days[day] || { day };
      days[day][j] = (days[day][j] || 0) + (Number(u.cost_usd) || 0);
    });
    const dayLabel = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day:"numeric", month:"short" });
    return { data: Object.values(days).sort((a, b) => a.day.localeCompare(b.day)).map(r => ({ ...r, label: dayLabel(r.day) })), keys };
  }, [usage]);
  // Six clearly separate hues (brandPalette puts two blues and two teals side by side); "Other" is always grey.
  const hues = [T.gold, T.blueBright || T.blue, T.positive, T.violet || "#8B7CF6", T.danger, T.cyan || "#5BC0DE"];
  const pal = keys.map((k, i) => k === "Other" ? (T.dim || T.muted) : hues[i % hues.length]);
  return (
    <ChartCard T={T} data-ai-cost="" icon={Coins} color={T.gold} title="What the assistant cost"
      insight={data.length ? `${fmtUsd(total)} over ${data.length} day${data.length === 1 ? "" : "s"}, by job` : "No calls logged yet"}
      legend={keys.map((k, i) => ({ label:k, color:pal[i] }))} height={isCompact ? 220 : 260}>
      {data.length === 0 ? <AiEmpty T={T} compact title="No spend yet" message="Every call to the assistant is logged with its cost." /> : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top:8, right:8, left:0, bottom:0 }}>
            <CartesianGrid stroke={T.border} strokeDasharray="3 4" vertical={false} />
            <XAxis dataKey="label" tick={{ fill:T.muted, fontSize:10.5 }} axisLine={false} tickLine={false} minTickGap={18} />
            <YAxis tickFormatter={(v) => "$" + (v >= 10 ? Math.round(v) : v.toFixed(1))} tick={{ fill:T.muted, fontSize:10.5 }} axisLine={false} tickLine={false} width={44} />
            <Tooltip cursor={{ fill: T.mode === "light" ? "rgba(16,42,71,0.05)" : "rgba(255,255,255,0.04)" }}
              content={<ChartTooltip T={T} fmt={(v) => fmtUsd(v)} />} />
            {keys.map((k, i) => <Bar key={k} dataKey={k} stackId="c" fill={pal[i]} radius={i === keys.length - 1 ? [3, 3, 0, 0] : 0} maxBarSize={36} />)}
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

export default AiStudioPage;
