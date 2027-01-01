// Super AI round 2 (22 Dec 2026): AI Studio additions, loaded with the AI Studio chunk only.
//  - Inbox rows for the new ai_suggestions kinds: money_check, inventory_price, past_followup, lesson, paper_check.
//  - The "Assistant test" view (ai_test_runs: score, verdicts by category, every question with the
//    database's figures and the assistant's answer, before → after when a retest ran).
//  - Readings explorer views for E-PDD file readings (epdd_file_readings) and inventory names (inventory_readings).
// Everything reads with the user's token (RLS: PMO / Head PMO; E-PDD readings also review viewers).
// Nothing here posts, emails or messages anyone: follow-up drafts are only copied.
import { useState, useEffect, useMemo } from "react";
import { Banknote, Tags, History, Lightbulb, FileDiff, Copy, Check, FolderOpen, FileText, ChevronDown, Search, ClipboardCheck,
  FlaskConical, Package, AlertTriangle, ArrowRight, RefreshCw, MessageSquareText } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { TYPE, SP, R, FONT } from "../theme.js";
import { Button, Input, Select } from "../ui.jsx";
import { HeroSwitch, ChartCard, hueText, toast, fmtDMY } from "../ds.jsx";
import { ChartTooltip } from "../charts.jsx";
import { AiSuggestion, AiThinking, AiEmpty, AiBadge, AiStatePill, SourceChip, aiTokens, aiStamp, aiModelLabel, fmtAiMs } from "../aikit.jsx";
import { bodyOf } from "./aiData.js";
import { Markdown } from "./Markdown.jsx";
import { brandSerif } from "../brandSerif.js";

const light = (T) => T.mode === "light";
const num = (v) => (v === null || v === undefined || v === "" || isNaN(Number(v))) ? null : Number(v);
const fmtN = (v, d = 0) => { const n = num(v); return n === null ? "—" : n.toLocaleString("en-US", { maximumFractionDigits: d }); };
const fmtD = (iso) => iso ? (fmtDMY(iso) || String(iso)) : "—";
const cap1 = (x) => String(x || "").replace(/[-_]+/g, " ").trim().replace(/^./, c => c.toUpperCase());

/** Fetch every row of a REST path in pages of 1,000 (PostgREST caps a response); null when the first page fails. */
export async function getAll(supa, token, path, max = 10) {
  const out = [];
  for (let i = 0; i < max; i++) {
    let rows;
    try { rows = await supa(`${path}${path.includes("?") ? "&" : "?"}limit=1000&offset=${i * 1000}`, {}, token); }
    catch (_) { if (i === 0) return null; break; }
    if (!Array.isArray(rows)) { if (i === 0) return null; break; }
    out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (_) { /* fall back */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok;
  } catch (_) { return false; }
}

function CopyButton({ T, text, label = "Copy", ...rest }) {
  const [done, setDone] = useState(false);
  return <Button T={T} size="sm" variant="subtle" icon={done ? Check : Copy} {...rest}
    onClick={async () => { const ok = await copyText(text); setDone(ok); if (ok) setTimeout(() => setDone(false), 2000);
      else toast({ tone:"info", message:"Could not copy: select the text and copy it by hand." }); }}>{done ? "Copied" : label}</Button>;
}

// ─── NEW SUGGESTION KINDS ────────────────────────────────────────────────────
export const MORE_KINDS = {
  money_check:     { label:"Budget checks", short:"Budget", one:"Budget check", Icon:Banknote },
  inventory_price: { label:"Price checks", short:"Prices", one:"Price check", Icon:Tags },
  past_followup:   { label:"Past follow-ups", short:"Follow-ups", tab:"Follow-ups", one:"Past follow-up", Icon:History },
  lesson:          { label:"Lessons", short:"Lessons", one:"Lesson draft", Icon:Lightbulb },
  // A paper the PMO has confirmed, read once more by Claude (1 Jan 2027); only what differs is listed. Not in the Simulation.
  ...(typeof window !== "undefined" && window.__PMO_SIM__ ? {} : { paper_check: { label:"Paper checks", short:"Papers", one:"Paper read twice", Icon:FileDiff } }),
};
const SEV = { high:"High", medium:"Medium", low:"Low" };
const sevTone = (T, s) => s === "high" ? T.danger : s === "medium" ? T.warning : (T.blueBright || T.blue);
const LESSON_CATS = ["process", "technical", "vendor", "budget", "schedule", "communication", "stakeholder"];
const LESSON_PHASES = ["planning", "execution", "closeout"];
const LESSON_CAT_LABEL = { vendor:"Vendor / Contractor" };

/** A lesson draft → the lessons_learned payload the Lessons form itself sends (LessonsLearned.jsx). */
export function lessonPayload(b, s, session) {
  return { project_id: s.project_id, title: String(b.title || s.title || "Lesson").slice(0, 300),
    category: LESSON_CATS.includes(b.category) ? b.category : "process",
    phase: LESSON_PHASES.includes(b.phase) ? b.phase : "execution",
    what_happened: b.what_happened || null, what_went_well: b.what_went_well || null,
    what_went_wrong: b.what_went_wrong || null, recommendation: b.recommendation || null,
    logged_by_name: session.username || session.full_name };
}
export function lessonText(b, title) {
  return [title || b.title, "",
    b.what_happened && `What happened: ${b.what_happened}`, b.what_went_well && `What went well: ${b.what_went_well}`,
    b.what_went_wrong && `What went wrong: ${b.what_went_wrong}`, b.recommendation && `Recommendation: ${b.recommendation}`,
    `Category: ${LESSON_CAT_LABEL[b.category] || cap1(b.category)} · Phase: ${cap1(b.phase)}`].filter(x => x !== null && x !== undefined && x !== false).join("\n");
}

const Label = ({ T, children, color }) => <span style={{ ...TYPE.label, color: color || T.muted }}>{children}</span>;
const Block = ({ T, label, children, color }) => children ? (
  <div style={{ marginTop:8, minWidth:0 }}>
    <Label T={T} color={color}>{label}</Label>
    <div style={{ ...TYPE.bodySm, color:T.textSoft || T.text, marginTop:2, overflowWrap:"anywhere", whiteSpace:"pre-wrap" }}>{children}</div>
  </div>) : null;
const Pill = ({ T, c, children, ...rest }) => <span {...rest} style={{ display:"inline-flex", alignItems:"center", gap:4, padding:"2px 8px", borderRadius:R.pill,
  font:`600 11px/1.35 ${FONT.body}`, color:hueText(T, c), background:`${c}${light(T) ? "17" : "22"}`, border:`1px solid ${c}${light(T) ? "4D" : "40"}`, whiteSpace:"nowrap" }}>{children}</span>;

function Expander({ T, open, onToggle, more, less }) {
  return <button type="button" onClick={onToggle} className="pmo-focusable" aria-expanded={open}
    style={{ alignSelf:"flex-start", background:"none", border:"none", cursor:"pointer", color:T.muted, padding:0, marginTop:8,
      ...TYPE.caption, display:"inline-flex", alignItems:"center", gap:4 }}>
    <ChevronDown size={12} style={{ transform: open ? "rotate(180deg)" : "none", transition:"transform .2s" }} />{open ? less : more}</button>;
}

/** One inbox row for a round-2 kind. onAct(s, "accept" | "fixed" | "dismiss" | "undo"). */
export function MoreSuggestionRow({ T, s, state, busy, canAct, chip, onAct, onOpenPast, onOpenFile, isCompact, canUndo = true }) {
  const b = bodyOf(s);
  const undo = canUndo ? () => onAct(s, "undo") : undefined;
  const common = { T, state, readOnly:!canAct, busy, onDismiss: () => onAct(s, "dismiss"), onUndo: undo, title: s.title || b.title };
  if (s.kind === "money_check") {
    const c = sevTone(T, b.severity);
    return <AiSuggestion {...common} kind={`${MORE_KINDS.money_check.one} · ${SEV[b.severity] || "Note"}`} icon={Banknote} tone={c}
      detail={<>{b.evidence && <span style={{ display:"block", overflowWrap:"anywhere" }}>{b.evidence}</span>}
        <Block T={T} label="Check" color={hueText(T, c)}>{b.question}</Block></>}
      sources={[chip].filter(Boolean)} acceptLabel="Mark checked" onAccept={() => onAct(s, "fixed")}
      data-ai-kind="money_check" data-severity={b.severity || ""} />;
  }
  if (s.kind === "inventory_price") {
    return <AiSuggestion {...common} kind={`${MORE_KINDS.inventory_price.one}${num(b.pct) !== null ? ` · ${fmtN(b.pct)}% gap` : ""}`} icon={Tags} tone={T.gold}
      detail={<PriceDetail T={T} b={b} isCompact={isCompact} />}
      sources={[chip, b.material ? { name:`SAP material ${b.material}`, icon:Package } : null].filter(Boolean)}
      acceptLabel="Mark asked" onAccept={() => onAct(s, "fixed")} data-ai-kind="inventory_price" />;
  }
  if (s.kind === "past_followup") {
    return <AiSuggestion {...common} kind={MORE_KINDS.past_followup.one} icon={History} tone={b.stuck ? T.danger : (T.violet || T.blue)}
      detail={<FollowDetail T={T} b={b} s={s} onOpenPast={onOpenPast} />}
      sources={[chip].filter(Boolean)} acceptLabel="Mark done" onAccept={() => onAct(s, "fixed")} data-ai-kind="past_followup" data-stuck={b.stuck ? "1" : "0"} />;
  }
  if (s.kind === "paper_check") {
    const file = b.file_path && onOpenFile ? () => onOpenFile(b) : undefined;
    return <AiSuggestion {...common} kind={`${MORE_KINDS.paper_check.one} · ${PAPER[b.paper] || "Paper"}`} icon={FileDiff} tone={T.warning}
      detail={<PaperDetail T={T} b={b} isCompact={isCompact} canAct={canAct && state === "open"} onOpen={chip?.onClick} />}
      sources={[b.file_name ? { name:b.file_name, icon:FileText, onClick:file, title: file ? "Open the paper" : b.file_name } : null].filter(Boolean)}
      dismissLabel="Keep the portal's figures" acceptLabel="Mark corrected" onAccept={() => onAct(s, "fixed")} data-ai-kind="paper_check" />;
  }
  // lesson
  const past = !s.project_id;
  return <AiSuggestion {...common} kind={`${MORE_KINDS.lesson.one} · ${LESSON_CAT_LABEL[b.category] || cap1(b.category || "lesson")}${b.phase ? " · " + cap1(b.phase) : ""}`}
    icon={Lightbulb} tone={T.gold} detail={<LessonDetail T={T} b={b} s={s} past={past} />}
    sources={[chip].filter(Boolean)} acceptLabel={past ? "Mark used" : "Add to lessons"}
    // Lessons learned holds current projects only, so a past project's lesson is copied and then marked used
    // (accepted, nothing inserted) instead of being left open or filed as dismissed (22 Dec 2026 review).
    onAccept={past ? () => onAct(s, "fixed") : () => onAct(s, "accept")}
    data-ai-kind="lesson" data-past={past ? "1" : "0"} />;
}

const PAPER = { cs:"Comparative statement", release_email:"Release email", pcr:"PCR" };
/** What the portal shows (confirmed by the PMO) beside what Claude reads in the same paper. */
function PaperDetail({ T, b, isCompact, canAct, onOpen }) {
  const rows = Array.isArray(b.differences) ? b.differences : [];
  // The tabs have no field for a figure: a paper is read anew there. Only the release date can be typed.
  const how = b.paper === "release_email" && rows.every(d => d.field === "PR released on") ? "change the date with the pencil on the PRs tab."
    : `press Unconfirm, Read again and then Confirm on the ${b.paper === "pcr" ? "PCR" : "PRs"} tab.`;
  const cell = { padding: isCompact ? "6px 8px" : "6px 10px", textAlign:"left", verticalAlign:"top", overflowWrap:"anywhere", borderTop:`1px solid ${T.border}` };
  return (
    <div style={{ minWidth:0 }}>
      <div style={{ marginTop:6, border:`1px solid ${T.border}`, borderRadius:R.md, overflow:"hidden", maxWidth:720 }}>
        <table data-ai-paper-diff="" style={{ borderCollapse:"collapse", width:"100%", tableLayout:"fixed", fontSize:12.5 }}>
          <thead><tr>{["Field", "In the portal", "Claude reads"].map(h =>
            <th key={h} style={{ ...TYPE.label, color:T.muted, background:T.surfaceRaised, textAlign:"left", padding: isCompact ? "6px 8px" : "6px 10px" }}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((d, i) => <tr key={i}>
            <td style={{ ...cell, color:T.muted }}>{d.field || "—"}</td>
            <td style={{ ...cell, color:T.text, fontVariantNumeric:"tabular-nums" }}>{String(d.kept ?? "") || "—"}</td>
            <td style={{ ...cell, color:hueText(T, T.warning), fontWeight:600, fontVariantNumeric:"tabular-nums" }}>{String(d.claude ?? "") || "—"}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginTop:8 }}>
        {onOpen && <Button T={T} size="sm" variant="ghost" icon={FolderOpen} onClick={onOpen} data-ai-open-project="" style={{ minHeight: isCompact ? 40 : undefined }}>Open the project</Button>}
        {canAct && <span style={{ ...TYPE.caption, color:T.muted }}>If Claude is right, {how}</span>}
      </div>
    </div>
  );
}

function PriceDetail({ T, b, isCompact }) {
  const lines = (Array.isArray(b.lines) ? b.lines : []).filter(l => num(l.price) !== null).sort((x, y) => Number(x.price) - Number(y.price));
  const min = num(b.min) ?? (lines[0] ? Number(lines[0].price) : 0), max = num(b.max) ?? (lines.length ? Number(lines[lines.length - 1].price) : 0);
  const span = Math.max(1, max - min);
  const [open, setOpen] = useState(false);
  const shown = open ? lines : lines.slice(0, 4);
  return (
    <div style={{ minWidth:0 }}>
      {b.name && <span style={{ display:"block", ...TYPE.caption, color:T.muted, overflowWrap:"anywhere" }}>{b.name}{b.unit ? ` · per ${b.unit}` : ""}</span>}
      {b.explanation && <span style={{ display:"block", marginTop:4, overflowWrap:"anywhere" }}>{b.explanation}</span>}
      {/* the spread: every purchase as a dot between the lowest and highest unit price */}
      {lines.length > 1 && <div data-ai-price-range="" style={{ marginTop:10, minWidth:0 }}>
        <div style={{ position:"relative", height:18, margin:"0 6px" }}>
          <div style={{ position:"absolute", left:0, right:0, top:8, height:3, borderRadius:2,
            background:`linear-gradient(90deg, ${T.positive}, ${T.warning}, ${T.danger})`, opacity:0.55 }} />
          {lines.map((l, i) => <span key={l.id || i} title={`PKR ${fmtN(l.price, 2)} · ${l.supplier || ""}`}
            style={{ position:"absolute", top:4, left:`calc(${((Number(l.price) - min) / span) * 100}% - 5px)`, width:10, height:10, borderRadius:"50%",
              background:T.surface, border:`2px solid ${hueText(T, T.gold)}`, boxShadow:`0 0 0 2px ${T.surface}` }} />)}
        </div>
        <div style={{ display:"flex", justifyContent:"space-between", gap:8, ...TYPE.caption, color:T.muted, marginTop:2 }}>
          <span>Lowest <b style={{ color:hueText(T, T.positive), fontWeight:700 }}>PKR {fmtN(min, 2)}</b></span>
          <span style={{ textAlign:"right" }}>Highest <b style={{ color:hueText(T, T.danger), fontWeight:700 }}>PKR {fmtN(max, 2)}</b>{num(b.pct) !== null ? ` · +${fmtN(b.pct)}%` : ""}</span>
        </div>
      </div>}
      {shown.length > 0 && (isCompact ? (
        <div style={{ display:"flex", flexDirection:"column", gap:6, marginTop:10 }}>
          {shown.map((l, i) => <div key={l.id || i} style={{ padding:"7px 9px", borderRadius:R.sm, border:`1px solid ${T.border}`, background:T.surfaceRaised, minWidth:0 }}>
            <div style={{ display:"flex", justifyContent:"space-between", gap:8 }}>
              <b style={{ color:T.text, fontVariantNumeric:"tabular-nums" }}>PKR {fmtN(l.price, 2)}</b>
              <span style={{ ...TYPE.caption, color:T.muted }}>Qty {fmtN(l.qty, 2)} · {fmtD(l.date)}</span></div>
            <div style={{ ...TYPE.caption, color:T.muted, overflowWrap:"anywhere" }}>{l.supplier || "—"} · PO {l.po || "—"}{l.project ? ` · ${l.project}` : ""}</div>
          </div>)}
        </div>
      ) : (
        <div className="pmo-scroll" style={{ overflowX:"auto", marginTop:10, border:`1px solid ${T.border}`, borderRadius:R.md }}>
          <table data-ai-price-lines="" style={{ borderCollapse:"collapse", width:"100%", fontSize:12.5 }}>
            <thead><tr>{["Unit price", "Qty", "Supplier", "PO date", "PO", "Project"].map((h, j) =>
              <th key={h} style={{ ...TYPE.label, color:T.muted, background:T.surfaceRaised, textAlign: j < 2 ? "right" : "left", padding:"6px 10px",
                borderBottom:`1px solid ${T.border}`, whiteSpace:"nowrap" }}>{h}</th>)}</tr></thead>
            <tbody>{shown.map((l, i) => {
              const hi = Number(l.price) === max, lo = Number(l.price) === min;
              return <tr key={l.id || i}>
                <td style={{ padding:"6px 10px", textAlign:"right", whiteSpace:"nowrap", fontVariantNumeric:"tabular-nums", fontWeight:600,
                  color: hi ? hueText(T, T.danger) : lo ? hueText(T, T.positive) : T.text }}>{fmtN(l.price, 2)}</td>
                <td style={{ padding:"6px 10px", textAlign:"right", fontVariantNumeric:"tabular-nums", color:T.textSoft }}>{fmtN(l.qty, 2)}</td>
                <td style={{ padding:"6px 10px", color:T.textSoft, minWidth:120 }}>{l.supplier || "—"}</td>
                <td style={{ padding:"6px 10px", color:T.muted, whiteSpace:"nowrap" }}>{fmtD(l.date)}</td>
                <td style={{ padding:"6px 10px", color:T.muted, whiteSpace:"nowrap", ...TYPE.mono, fontSize:11.5 }}>{l.po || "—"}</td>
                <td style={{ padding:"6px 10px", color:T.muted, minWidth:120 }}>{l.project || "—"}</td>
              </tr>; })}</tbody>
          </table>
        </div>))}
      {lines.length > 4 && <Expander T={T} open={open} onToggle={() => setOpen(v => !v)} more={`Show all ${lines.length} purchases`} less="Show fewer" />}
      <Block T={T} label="Ask procurement" color={hueText(T, T.gold)}>{b.question}</Block>
    </div>
  );
}

function FollowDetail({ T, b, s, onOpenPast }) {
  const a = aiTokens(T);
  return (
    <div style={{ minWidth:0 }}>
      {b.stuck && <div style={{ marginBottom:6 }}><Pill T={T} c={T.danger} data-ai-stuck=""><AlertTriangle size={11} /> Stuck</Pill></div>}
      {b.summary && <span style={{ display:"block", overflowWrap:"anywhere" }}>{b.summary}</span>}
      <Block T={T} label="What is holding it" color={b.stuck ? hueText(T, T.danger) : undefined}>{b.blocking}</Block>
      <Block T={T} label="Next step" color={a.goldInk}>{b.next_step}</Block>
      {b.draft_message && <div data-ai-draft-message="" style={{ marginTop:10, padding:"10px 12px", borderRadius:R.md, minWidth:0,
        border:`1px solid ${a.indigo}40`, background:`${a.indigo}${light(T) ? "0D" : "14"}` }}>
        <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:4 }}>
          <MessageSquareText size={12} color={a.indigoInk} /><Label T={T} color={a.indigoInk}>Draft message · not sent</Label></div>
        <div style={{ ...TYPE.bodySm, color:T.text, whiteSpace:"pre-wrap", overflowWrap:"anywhere" }}>{b.draft_message}</div>
      </div>}
      <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:8 }}>
        {b.draft_message && <CopyButton T={T} text={b.draft_message} label="Copy message" data-ai-copy="" />}
        {s.past_project_id && onOpenPast && <Button T={T} size="sm" variant="ghost" icon={FolderOpen}
          onClick={() => onOpenPast(s.past_project_id)} data-ai-open-past="">Open the project</Button>}
      </div>
    </div>
  );
}

function LessonDetail({ T, b, s, past }) {
  const [open, setOpen] = useState(false);
  const a = aiTokens(T);
  return (
    <div style={{ minWidth:0 }}>
      {b.what_happened && <span style={{ display:"block", overflowWrap:"anywhere", ...(open ? {} : { display:"-webkit-box", WebkitLineClamp:3, WebkitBoxOrient:"vertical", overflow:"hidden" }) }}>{b.what_happened}</span>}
      <Block T={T} label="Recommendation" color={a.goldInk}>{b.recommendation}</Block>
      {open && <>
        <Block T={T} label="What went well" color={hueText(T, T.positive)}>{b.what_went_well}</Block>
        <Block T={T} label="What went wrong" color={hueText(T, T.danger)}>{b.what_went_wrong}</Block>
        <Block T={T} label="From the record">{b.source}</Block>
      </>}
      <div style={{ display:"flex", gap:8, flexWrap:"wrap", alignItems:"center" }}>
        <Expander T={T} open={open} onToggle={() => setOpen(v => !v)} more="Show the full draft" less="Show less" />
        {past && <span style={{ marginTop:8, display:"inline-flex", gap:6, alignItems:"center", flexWrap:"wrap" }}>
          <CopyButton T={T} text={lessonText(b, s.title)} label="Copy lesson" data-ai-copy="" />
          <span style={{ ...TYPE.caption, color:T.muted }}>Past project: Lessons learned holds current projects only.</span></span>}
      </div>
    </div>
  );
}

// ─── ASSISTANT TEST ──────────────────────────────────────────────────────────
const VERDICTS = ["correct", "partly", "wrong", "refused", "error"];
const VLABEL = { correct:"Correct", partly:"Partly right", wrong:"Wrong", refused:"Refused", error:"Error" };
export const verdictTone = (T, v) => v === "correct" ? T.positive : v === "partly" ? T.warning : v === "wrong" ? T.danger
  : v === "refused" ? (T.violet || T.blueBright || T.blue) : (T.dim || T.muted);
const CATS = { overview:"Overview", stage:"Stages", campus:"Campuses", manager:"Managers", ranking:"Rankings", condition:"Conditions", project:"Single projects" };
const catLabel = (c) => CATS[c] || cap1(c || "other");
const finalVerdict = (r) => r.retest_verdict || r.verdict || "error";

function VerdictPill({ T, v, small }) {
  const c = verdictTone(T, v);
  return <span data-verdict={v} style={{ display:"inline-flex", alignItems:"center", gap:5, padding: small ? "1px 7px" : "2px 9px", borderRadius:R.pill,
    font:`600 ${small ? 10.5 : 11}px/1.35 ${FONT.body}`, color:hueText(T, c), background:`${c}${light(T) ? "17" : "22"}`,
    border:`1px solid ${c}${light(T) ? "4D" : "40"}`, whiteSpace:"nowrap" }}>
    <span aria-hidden="true" style={{ width:6, height:6, borderRadius:"50%", background:c }} />{VLABEL[v] || cap1(v)}</span>;
}

/** Score ring: correct share as a gold → green arc. */
function Ring({ T, pct, size = 112 }) {
  const r = size / 2 - 9, c = 2 * Math.PI * r;
  const [shown, setShown] = useState(0);
  useEffect(() => { const t = setTimeout(() => setShown(pct), 60); return () => clearTimeout(t); }, [pct]);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${pct}% correct`} style={{ flexShrink:0 }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={T.border} strokeWidth="8" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={T.positive} strokeWidth="8" strokeLinecap="round"
        strokeDasharray={`${(shown / 100) * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} className="ai-ring-arc"
        style={{ transition:"stroke-dasharray 1.1s cubic-bezier(.2,.8,.2,1)" }} />
      <text x="50%" y="48%" textAnchor="middle" dominantBaseline="middle" style={{ font:`600 26px ${brandSerif()}`, fill:T.text }}>{pct}%</text>
      <text x="50%" y="68%" textAnchor="middle" dominantBaseline="middle" style={{ font:`600 10.5px ${FONT.body}`, fill:T.muted, letterSpacing:"0.06em" }}>CORRECT</text>
    </svg>
  );
}

export function AssistantTest({ T, session, supa, isCompact }) {
  const t = session?.access_token;
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState(false);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [verdict, setVerdict] = useState("");   // "" = not yet chosen → "needs" when anything needs a look
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(15);
  const load = async () => {
    setErr(false); setRows(null); setStartedAt(Date.now());
    const r = await getAll(supa, t, "/rest/v1/ai_test_runs?select=*&order=qno.asc", 3);
    if (r === null) setErr(true); else setRows(r);
  };
  useEffect(() => { load(); }, [t]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setLimit(15); }, [verdict, cat, q]);

  const stats = useMemo(() => {
    const all = rows || [];
    const count = (k, f = (r) => r.verdict) => all.filter(r => f(r) === k).length;
    const retested = all.filter(r => r.retest_verdict);
    const byCat = {};
    all.forEach(r => { const c = catLabel(r.category); byCat[c] = byCat[c] || { cat:c }; const v = finalVerdict(r); byCat[c][v] = (byCat[c][v] || 0) + 1; });
    return { n: all.length, before: Object.fromEntries(VERDICTS.map(v => [v, count(v)])), after: Object.fromEntries(VERDICTS.map(v => [v, count(v, finalVerdict)])),
      retested: retested.length, improved: retested.filter(r => r.verdict !== "correct" && r.retest_verdict === "correct").length,
      byCat: Object.values(byCat).sort((a, b) => VERDICTS.reduce((s, v) => s + (b[v] || 0), 0) - VERDICTS.reduce((s, v) => s + (a[v] || 0), 0)),
      cost: all.reduce((s, r) => s + (Number(r.cost_usd) || 0), 0), ms: all.filter(r => r.ms).map(r => r.ms) };
  }, [rows]);

  if (err) return <AiEmpty T={T} title="The test results could not load" message="Try again in a moment."
    action={<Button T={T} size="sm" variant="ghost" icon={RefreshCw} onClick={load}>Try again</Button>} data-ai-test-error="" />;
  if (!rows) return <AiThinking T={T} label="Loading the assistant test" startedAt={startedAt} lines={4} data-ai-test-loading="" />;
  if (!rows.length) return <AiEmpty T={T} title="No test run yet" data-ai-test-empty=""
    message="When the assistant is tested, every question shows here with the database's figures and the assistant's answer." />;

  const needs = (r) => finalVerdict(r) !== "correct";
  const vSel = verdict || (stats.n - stats.after.correct > 0 ? "needs" : "all");
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const list = rows.filter(r => (vSel === "all" || (vSel === "needs" ? needs(r) : finalVerdict(r) === vSel))
    && (!cat || r.category === cat) && words.every(w => `${r.qno} ${r.question} ${r.note || ""} ${r.retest_note || ""}`.toLowerCase().includes(w)));
  const cats = [...new Set(rows.map(r => r.category).filter(Boolean))];
  const pctOf = (v, o = stats.after) => stats.n ? Math.round((o[v] / stats.n) * 100) : 0;
  const pal = Object.fromEntries(VERDICTS.map(v => [VLABEL[v], verdictTone(T, v)]));
  const chartData = stats.byCat.map(c => ({ cat:c.cat, ...Object.fromEntries(VERDICTS.map(v => [VLABEL[v], c[v] || 0])) }));
  const avgMs = stats.ms.length ? stats.ms.reduce((a, b) => a + b, 0) / stats.ms.length : null;
  const a = aiTokens(T);

  return (
    <section data-ai-test="" style={{ display:"flex", flexDirection:"column", gap: isCompact ? SP.md : SP.lg, minWidth:0 }}>
      <div style={{ display:"grid", gap: isCompact ? SP.md : SP.lg, gridTemplateColumns: isCompact ? "minmax(0,1fr)" : "minmax(0, 5fr) minmax(0, 7fr)" }}>
        {/* score */}
        <div data-ai-test-score="" className="ai-rise" style={{ padding: isCompact ? SP.md : SP.lg, borderRadius:R.lg, minWidth:0, color:T.text, justifyContent:"space-between",
          border:"1px solid transparent", background:`${a.wash} padding-box, linear-gradient(${T.surface}, ${T.surface}) padding-box, ${a.edge} border-box`,
          display:"flex", flexDirection:"column", gap:SP.md }}>
          <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}><AiBadge T={T} live={false} label="Assistant test" />
            <span style={{ ...TYPE.caption, color:T.muted }}>{stats.n} questions · graded against the database</span></div>
          <div style={{ display:"flex", alignItems:"center", gap: isCompact ? SP.md : SP.lg, flexWrap:"wrap" }}>
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
              <Ring T={T} pct={pctOf("correct")} size={isCompact ? 100 : 118} />
              <span style={{ ...TYPE.caption, color:T.muted }}>{stats.after.correct} of {stats.n} right</span></div>
            <div style={{ flex:"1 1 180px", minWidth:0, display:"grid", gridTemplateColumns:"repeat(2, minmax(0,1fr))", gap:6 }}>
              {VERDICTS.filter(v => v !== "correct").map(v => <button key={v} type="button" onClick={() => setVerdict(vSel === v ? "all" : v)} className="pmo-focusable" aria-pressed={vSel === v}
                data-ai-test-count={v} style={{ textAlign:"left", cursor:"pointer", padding:"6px 9px", borderRadius:R.md, minWidth:0,
                  border:`1px solid ${vSel === v ? verdictTone(T, v) : T.border}`, background: vSel === v ? `${verdictTone(T, v)}${light(T) ? "12" : "1C"}` : T.surfaceRaised }}>
                <div style={{ font:`600 18px/1.15 ${FONT.body}`, color:T.text, fontVariantNumeric:"tabular-nums" }}>{stats.after[v]}</div>
                <div style={{ ...TYPE.caption, color:hueText(T, verdictTone(T, v)), whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{VLABEL[v]} · {pctOf(v)}%</div>
              </button>)}
            </div>
          </div>
          {stats.retested > 0 && <div data-ai-test-retest="" style={{ ...TYPE.bodySm, color:T.textSoft, display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
            <span>Before the fixes <b style={{ color:T.text }}>{pctOf("correct", stats.before)}%</b></span><ArrowRight size={13} color={T.muted} />
            <span>after <b style={{ color:hueText(T, T.positive) }}>{pctOf("correct")}%</b></span>
            <span style={{ color:T.muted }}>· {stats.retested} retested, {stats.improved} now correct</span></div>}
          <div style={{ ...TYPE.caption, color:T.muted }}>
            {avgMs !== null ? `Average answer ${fmtAiMs(Math.round(avgMs))}` : ""}{stats.cost ? ` · answers cost $${stats.cost.toFixed(2)}` : ""}
            {" · "}A judge model compared each answer with the figures computed from the database.</div>
        </div>
        {/* by category */}
        <ChartCard T={T} data-ai-test-chart="" icon={FlaskConical} color={T.violet || T.blue} title="Verdicts by kind of question"
          insight={`${stats.byCat.length} kinds of question, ${stats.n} in all`} height={isCompact ? 250 : 236}
          legend={VERDICTS.filter(v => stats.after[v]).map(v => ({ label:VLABEL[v], color:verdictTone(T, v) }))}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ top:4, right:12, left:0, bottom:0 }} barCategoryGap="22%">
              <CartesianGrid stroke={T.border} strokeDasharray="3 4" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fill:T.muted, fontSize:10.5 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="cat" width={isCompact ? 92 : 104} tick={{ fill:T.textSoft || T.text, fontSize:11 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: light(T) ? "rgba(16,42,71,0.05)" : "rgba(255,255,255,0.04)" }} content={<ChartTooltip T={T} fmt={(v) => String(v)} />} />
              {VERDICTS.map((v, i) => <Bar key={v} dataKey={VLABEL[v]} stackId="v" fill={pal[VLABEL[v]]} maxBarSize={18}
                radius={i === VERDICTS.length - 1 ? [0, 3, 3, 0] : 0} />)}
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div style={{ display:"flex", gap:SP.sm, flexWrap:"wrap", alignItems:"center" }}>
        <HeroSwitch T={T} onDark={false} size="sm" value={vSel} onChange={setVerdict} data-ai-test-filter=""
          items={[["needs", `Needs a look · ${stats.n - stats.after.correct}`], ["all", `All · ${stats.n}`],
            ...(isCompact ? [] : VERDICTS.filter(v => stats.after[v]).map(v => [v, `${VLABEL[v]} · ${stats.after[v]}`, verdictTone(T, v)]))]} />
        <div style={{ display:"flex", gap:SP.sm, flexWrap:"wrap", alignItems:"center", marginLeft: isCompact ? 0 : "auto", flex: isCompact ? "1 1 100%" : "0 1 auto", minWidth:0 }}>
          <Select T={T} size="sm" value={cat} onChange={(e) => setCat(e?.target ? e.target.value : e)} active={!!cat}>
            <option value="">All kinds</option>
            {cats.map(c => <option key={c} value={c}>{catLabel(c)}</option>)}
          </Select>
          <div style={{ flex:"1 1 200px", minWidth:0, maxWidth: isCompact ? "none" : 280 }}>
            <Input T={T} size="sm" icon={Search} value={q} onChange={(e) => setQ(e?.target ? e.target.value : e)} onClear={() => setQ("")} full
              placeholder="Search questions and notes…" data-ai-test-search="" />
          </div>
        </div>
      </div>

      {list.length === 0 ? <AiEmpty T={T} compact celebrate={vSel === "needs" && !q && !cat} title={vSel === "needs" ? "Every answer is correct" : "No question matches"}
          message={vSel === "needs" ? "The judge found nothing to look at here." : "Try another filter or search."} /> : (
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {list.slice(0, limit).map((r, i) => <TestRow key={r.id || r.qno} T={T} r={r} i={i} isCompact={isCompact} />)}
          {list.length > limit && <Button T={T} size="sm" variant="ghost" icon={ChevronDown} onClick={() => setLimit(l => l + 30)}
            style={{ alignSelf:"center" }}>Show more ({list.length - limit})</Button>}
        </div>)}
    </section>
  );
}

function TestRow({ T, r, i, isCompact }) {
  const [open, setOpen] = useState(false);
  const v = r.verdict || "error", v2 = r.retest_verdict;
  const c = verdictTone(T, v2 || v);
  const srcs = (Array.isArray(r.sources) ? r.sources : []).slice(0, 8).map(s => typeof s === "string" ? { name:s } : { name:s.label || s.name || "Source", page:s.page,
    icon: s.kind === "doc" ? FileText : s.kind === "project" ? FolderOpen : ClipboardCheck });
  return (
    <article data-ai-test-row="" data-verdict={v2 || v} className="ai-rise" style={{ animationDelay:`${Math.min(i, 10) * 30}ms`, position:"relative", minWidth:0,
      padding:`${SP.md}px ${SP.md}px ${SP.md}px ${SP.lg}px`, borderRadius:R.md, background:T.surface, border:`1px solid ${T.border}`,
      boxShadow: light(T) ? T.shadowSm : "none", overflow:"hidden" }}>
      <span aria-hidden="true" style={{ position:"absolute", left:0, top:0, bottom:0, width:3, background:c }} />
      <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
        <span style={{ ...TYPE.mono, fontSize:11, color:T.muted }}>#{r.qno}</span>
        <span style={{ ...TYPE.label, color:T.muted }}>{catLabel(r.category)}</span>
        <span style={{ marginLeft:"auto", display:"inline-flex", alignItems:"center", gap:5 }} data-ai-test-verdicts="">
          {v2 ? <><VerdictPill T={T} v={v} small /><ArrowRight size={12} color={T.muted} aria-label="after the retest" /><VerdictPill T={T} v={v2} /></> : <VerdictPill T={T} v={v} />}
        </span>
      </div>
      <div style={{ font:`600 14px/1.4 ${FONT.body}`, color:T.text, marginTop:4, overflowWrap:"anywhere" }}>{r.question}</div>
      {(r.retest_note || r.note) && <div style={{ ...TYPE.bodySm, color:T.muted, marginTop:3, overflowWrap:"anywhere" }}>
        <b style={{ color:T.textSoft || T.text, fontWeight:600 }}>Judge: </b>{v2 ? (r.retest_note || r.note) : r.note}</div>}
      <Expander T={T} open={open} onToggle={() => setOpen(o => !o)} more="Show the figures and the answer" less="Hide" />
      {open && <div data-ai-test-detail="" style={{ marginTop:SP.sm, display:"grid", gap:SP.md, gridTemplateColumns: isCompact ? "minmax(0,1fr)" : "minmax(0, 2fr) minmax(0, 3fr)" }}>
        <div style={{ minWidth:0, alignSelf:"start", padding:SP.md, borderRadius:R.md, border:`1px solid ${T.positive}40`, background:`${T.positive}${light(T) ? "0A" : "10"}` }}>
          <Label T={T} color={hueText(T, T.positive)}>Correct figures · from the database</Label>
          <div style={{ marginTop:6 }}><Expected T={T} v={r.expected} /></div>
        </div>
        <div style={{ minWidth:0, display:"flex", flexDirection:"column", gap:SP.sm }}>
          {v2 && r.retest_answer ? <>
            <AnswerBox T={T} label="After the fixes" v={v2} text={r.retest_answer} />
            <AnswerBox T={T} label="Before" v={v} text={r.answer} note={r.retest_note ? r.note : null} dim />
          </> : <AnswerBox T={T} label="The assistant's answer" v={v} text={r.answer} error={v === "error" ? r.note : null} />}
          {srcs.length > 0 && <div style={{ display:"flex", flexWrap:"wrap", gap:6, alignItems:"center" }}>
            <Label T={T}>Sources</Label>{srcs.map((s, k) => <SourceChip key={k} T={T} {...s} max={180} />)}</div>}
          <div style={{ ...TYPE.caption, color:T.dim || T.muted }}>
            {[r.answer_model && aiModelLabel(r.answer_model), r.ms && fmtAiMs(r.ms), num(r.cost_usd) !== null && `$${Number(r.cost_usd).toFixed(3)}`, aiStamp(r.created_at)].filter(Boolean).join(" · ")}</div>
        </div>
      </div>}
    </article>
  );
}

function AnswerBox({ T, label, v, text, note, error, dim }) {
  return <div style={{ minWidth:0, padding:SP.md, borderRadius:R.md, border:`1px solid ${T.border}`, background: dim ? "transparent" : T.surfaceRaised, opacity: dim ? 0.85 : 1 }}>
    <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:6, flexWrap:"wrap" }}><Label T={T}>{label}</Label><VerdictPill T={T} v={v} small /></div>
    {text ? <Markdown T={T} text={text} compact /> : <div style={{ ...TYPE.bodySm, color:T.muted }}>{error ? `No answer: ${error}` : "No answer was returned."}</div>}
    {note && <div style={{ ...TYPE.caption, color:T.muted, marginTop:6 }}>Judge then: {note}</div>}
  </div>;
}

const KEY_LABEL = { count:"Projects", df:"DF recommended", approved:"Approved", released:"Released", payments:"Payments made", projects:"Projects",
  top:"Ranking", by_campus:"By campus", budgeted:"Budgeted", non_budgeted:"Non-Budgeted", name:"Name", code:"Code", campus:"Campus", stage:"Stage",
  release_date:"Release date", planned_end:"Planned end", pct_complete:"% complete", managers:"Managers" };
const MONEY = /^(df|approved|released|payments)$/;
function fmtVal(k, v) {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "number") return MONEY.test(k) ? `PKR ${fmtN(v, 2)}` : k === "pct_complete" ? `${v}%` : fmtN(v, 2);
  if (/date|end$/.test(k) && /^\d{4}-\d{2}-\d{2}/.test(String(v))) return fmtD(v);
  if (typeof v === "string" && MONEY.test(k) && num(v) !== null) return `PKR ${fmtN(v, 2)}`;
  return String(v);
}
/** The database's figures for a question (expected jsonb), shown plainly. */
function Expected({ T, v }) {
  if (v === null || v === undefined) return <span style={{ ...TYPE.bodySm, color:T.muted }}>Not recorded.</span>;
  if (typeof v !== "object") return <span style={{ ...TYPE.bodySm, color:T.text }}>{String(v)}</span>;
  const entries = Object.entries(v);
  return <div style={{ display:"flex", flexDirection:"column", gap:6, minWidth:0 }}>
    {entries.map(([k, x]) => {
      const lab = KEY_LABEL[k] || cap1(k);
      if (Array.isArray(x)) {
        if (!x.length) return <Row key={k} T={T} k={lab} v={k === "projects" ? "none" : "—"} />;
        if (typeof x[0] === "object" && x[0]) {
          const cols = Object.keys(x[0]);
          return <div key={k} style={{ minWidth:0 }}><Label T={T}>{lab}</Label>
            <ol style={{ margin:"4px 0 0", paddingLeft:20, ...TYPE.bodySm, color:T.textSoft }}>
              {x.map((o, j) => <li key={j} style={{ overflowWrap:"anywhere" }}>{cols.map((c, ci) => <span key={c}>{ci ? " · " : ""}
                {ci ? <b style={{ color:T.text, fontVariantNumeric:"tabular-nums" }}>{fmtVal(c, o[c])}</b> : fmtVal(c, o[c])}</span>)}</li>)}</ol></div>;
        }
        return <div key={k} style={{ minWidth:0 }}><Label T={T}>{lab} · {x.length}{x.length >= 40 ? "+" : ""}</Label>
          <ul style={{ margin:"4px 0 0", paddingLeft:18, ...TYPE.bodySm, color:T.textSoft, maxHeight:180, overflow:"auto" }} className="pmo-scroll">
            {x.map((s, j) => <li key={j} style={{ overflowWrap:"anywhere" }}>{String(s)}</li>)}</ul></div>;
      }
      if (x && typeof x === "object") return <div key={k}><Label T={T}>{lab}</Label><div style={{ marginTop:4, paddingLeft:8, borderLeft:`2px solid ${T.border}` }}><Expected T={T} v={x} /></div></div>;
      return <Row key={k} T={T} k={lab} v={fmtVal(k, x)} />;
    })}
  </div>;
}
const Row = ({ T, k, v }) => <div style={{ display:"flex", justifyContent:"space-between", gap:SP.sm, ...TYPE.bodySm, minWidth:0 }}>
  <span style={{ color:T.muted }}>{k}</span><b style={{ color:T.text, fontWeight:600, textAlign:"right", fontVariantNumeric:"tabular-nums", overflowWrap:"anywhere" }}>{v}</b></div>;

// ─── READINGS: E-PDD FILES AND INVENTORY NAMES ───────────────────────────────
const EPDD_SLOT = { general:"General", simpleprocurement:"Simple procurement", simple_procurement:"Simple procurement",
  newconstruction:"New construction", new_construction:"New construction", renovation:"Renovation / maintenance", charter:"Charter" };
export function EpddReadings({ T, session, supa, isCompact, q, pddById, DocCard }) {
  const [rows, setRows] = useState(null);
  const [limit, setLimit] = useState(12);
  const [startedAt] = useState(Date.now());
  useEffect(() => {
    let alive = true;
    getAll(supa, session.access_token, "/rest/v1/epdd_file_readings?select=id,epdd_file_id,pdd_id,file_name,category,doc_type,title,summary,facts,pages,status,error,model,confirmed,created_at&order=pdd_id.desc,created_at.desc", 5)
      .then(r => { if (alive) setRows(r || []); });
    return () => { alive = false; };
  }, [session.access_token]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setLimit(12); }, [q]);
  if (!rows) return <AiThinking T={T} label="Loading E-PDD file readings" startedAt={startedAt} lines={3} />;
  const words = String(q || "").toLowerCase().split(/\s+/).filter(Boolean);
  const pddName = (r) => { const p = pddById[String(r.pdd_id)]; return p ? `${p.pdd_number || "PDD"} · ${p.project_name || ""}` : r.pdd_id ? `PDD ${r.pdd_id}` : ""; };
  const hay = (r) => [r.title, r.file_name, r.summary, r.doc_type, r.category, pddName(r), pddById[String(r.pdd_id)]?.campus,
    ...(Array.isArray(r.facts) ? r.facts.map(f => `${f.label} ${f.value}`) : [])].join(" ").toLowerCase();
  const list = rows.filter(r => words.every(w => hay(r).includes(w)));
  if (!list.length) return <AiEmpty T={T} compact title={q ? "No reading matches" : "No E-PDD files read yet"}
    message={q ? `Nothing read mentions “${q}”.` : "Quotations, BOQs and layouts attached to PDDs appear here once the assistant has read them."} />;
  return <>
    <div data-ai-epdd-readings="" style={{ display:"grid", gap:SP.sm, gridTemplateColumns: isCompact ? "1fr" : "repeat(auto-fill, minmax(340px, 1fr))" }}>
      {list.slice(0, limit).map((r, i) => <DocCard key={r.id} T={T} r={r} i={i} kicker={EPDD_SLOT[String(r.category || "").toLowerCase()] || cap1(r.category)}
        projChip={pddName(r) ? { name:pddName(r), icon:ClipboardCheck } : null} />)}
    </div>
    {list.length > limit && <Button T={T} size="sm" variant="ghost" icon={ChevronDown} onClick={() => setLimit(l => l + 24)}
      style={{ alignSelf:"center" }}>Show more ({list.length - limit})</Button>}
  </>;
}

const CLASS = { equipment:"Equipment & assets", building:"Building works", consumable:"Consumables", service:"Services" };
const classTone = (T, c) => c === "equipment" ? (T.blueBright || T.blue) : c === "building" ? T.gold : c === "consumable" ? T.positive : (T.violet || T.blue);
export function InventoryNames({ T, session, supa, isCompact, q, projById, onOpenProject }) {
  const t = session.access_token;
  const [rows, setRows] = useState(null);
  const [items, setItems] = useState({});
  const [only, setOnly] = useState("all");
  const [limit, setLimit] = useState(20);
  const [startedAt] = useState(Date.now());
  useEffect(() => {
    let alive = true;
    getAll(supa, t, "/rest/v1/inventory_readings?select=id,inventory_item_id,plain_name,item_kind,suggested_class,note,created_at&order=created_at.asc", 10)
      .then(r => { if (alive) setRows(r || []); });
    return () => { alive = false; };
  }, [t]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setLimit(20); }, [q, only]);
  const words = String(q || "").toLowerCase().split(/\s+/).filter(Boolean);
  const list = (rows || []).filter(r => (only === "all" || (only === "note" ? r.note : r.suggested_class === only))
    && words.every(w => `${r.plain_name} ${r.item_kind} ${r.note || ""} ${CLASS[r.suggested_class] || ""} ${items[r.inventory_item_id]?.description || ""}`.toLowerCase().includes(w)));
  const shown = list.slice(0, limit);
  const key = shown.map(r => r.inventory_item_id).join(",");
  // The SAP lines (description, PO, supplier, project) for what is on screen only.
  useEffect(() => {
    const ids = shown.map(r => r.inventory_item_id).filter(id => id && !items[id]);
    if (!ids.length) return;
    let alive = true;
    (async () => {
      const out = {};
      for (let i = 0; i < ids.length; i += 60) {
        try {
          const r = await supa(`/rest/v1/inventory_items?select=id,po_number,po_item,description,supplier_name,sap_project_name,sap_project_code,project_id,qty,unit,total,currency&id=in.(${ids.slice(i, i + 60).join(",")})`, {}, t);
          (Array.isArray(r) ? r : []).forEach(x => { out[x.id] = x; });
        } catch (_) { /* no line, no detail */ }
      }
      ids.forEach(id => { if (!out[id]) out[id] = { id, missing:true }; });
      if (alive) setItems(m => ({ ...m, ...out }));
    })();
    return () => { alive = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!rows) return <AiThinking T={T} label="Loading inventory names" startedAt={startedAt} lines={3} />;
  const n = (k) => rows.filter(r => k === "note" ? r.note : r.suggested_class === k).length;
  return <>
    {rows.length > 0 && <div style={{ display:"flex", gap:SP.sm, flexWrap:"wrap", alignItems:"center" }}>
      <HeroSwitch T={T} onDark={false} size="sm" value={only} onChange={setOnly} data-ai-inv-filter=""
        items={[["all", `All · ${rows.length}`], ["note", `Odd lines · ${n("note")}`, T.warning],
          ...(isCompact ? [] : Object.keys(CLASS).filter(k => n(k)).map(k => [k, `${CLASS[k]} · ${n(k)}`, classTone(T, k)]))]} />
    </div>}
    {!list.length ? <AiEmpty T={T} compact title={rows.length ? "No line matches" : "No inventory lines named yet"}
        message={rows.length ? "Try another filter or search." : "Plain-English names of the SAP purchase lines appear here once the assistant has read them."} /> : (
      <div data-ai-inv-readings="" style={{ display:"grid", gap:6, gridTemplateColumns: isCompact ? "1fr" : "repeat(auto-fill, minmax(420px, 1fr))" }}>
        {shown.map((r, i) => {
          const it = items[r.inventory_item_id]; const c = classTone(T, r.suggested_class); const p = it?.project_id ? projById[it.project_id] : null;
          return <article key={r.id} data-ai-inv-reading="" className="ai-rise" style={{ animationDelay:`${Math.min(i, 12) * 25}ms`, minWidth:0, position:"relative",
            padding:`10px 12px 10px 15px`, borderRadius:R.md, background:T.surface, border:`1px solid ${r.note ? `${T.warning}66` : T.border}`, overflow:"hidden" }}>
            <span aria-hidden="true" style={{ position:"absolute", left:0, top:0, bottom:0, width:3, background:c }} />
            <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
              <span style={{ font:`600 14px/1.3 ${FONT.body}`, color:T.text, overflowWrap:"anywhere", flex:"1 1 180px", minWidth:0 }}>{r.plain_name || "—"}</span>
              {r.item_kind && <span style={{ ...TYPE.caption, color:T.muted }}>{r.item_kind}</span>}
              {r.suggested_class && <Pill T={T} c={c}>{CLASS[r.suggested_class] || cap1(r.suggested_class)}</Pill>}
            </div>
            <div style={{ ...TYPE.caption, color:T.dim || T.muted, marginTop:3, overflowWrap:"anywhere", ...TYPE.mono, fontSize:11 }}>
              {it ? (it.missing ? "SAP line not available" : `SAP: ${it.description || "—"}`) : "…"}</div>
            {it && !it.missing && <div style={{ ...TYPE.caption, color:T.muted, marginTop:2, overflowWrap:"anywhere" }}>
              {[it.po_number && `PO ${it.po_number}/${it.po_item}`, it.supplier_name, num(it.qty) !== null && `${fmtN(it.qty, 2)} ${it.unit || ""}`.trim(),
                num(it.total) !== null && `${it.currency || "PKR"} ${fmtN(it.total, 0)}`].filter(Boolean).join(" · ")}
              {(p || it.sap_project_name) && <> · {p ? <button type="button" onClick={() => onOpenProject?.(p.id)} className="pmo-focusable"
                style={{ background:"none", border:"none", padding:0, cursor:"pointer", color:hueText(T, T.blueBright || T.blue), font:"inherit", textDecoration:"underline", textUnderlineOffset:2 }}>{p.name}</button>
                : it.sap_project_name}</>}</div>}
            {r.note && <div style={{ ...TYPE.bodySm, color:hueText(T, T.warning), marginTop:5, display:"flex", gap:5, alignItems:"flex-start" }}>
              <AlertTriangle size={13} style={{ flexShrink:0, marginTop:2 }} /><span style={{ overflowWrap:"anywhere" }}>{r.note}</span></div>}
          </article>;
        })}
      </div>)}
    {list.length > limit && <Button T={T} size="sm" variant="ghost" icon={ChevronDown} onClick={() => setLimit(l => l + 40)}
      style={{ alignSelf:"center" }}>Show more ({list.length - limit})</Button>}
  </>;
}

