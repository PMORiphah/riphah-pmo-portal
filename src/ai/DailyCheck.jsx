// AI Studio: the daily check (1 Jan 2027). Every day from 8:00 (Pakistan) Claude reads what is new in the portal (function `daily-check`, one row
// per run in `ai_checks`, what is still waiting from the RPC `ai_unread`). This card says when it last ran and what came of it, what is waiting and
// what cannot be read. While a run is at work it looks every 5 seconds, otherwise it asks once. The Head PMO reads; the PMO can start a check.
// Gemini reads only what a person hands to it with "Use Gemini".
import { useState, useEffect, useRef, useCallback } from "react";
import { CalendarCheck, ChevronDown, FolderOpen, Play, RefreshCw } from "lucide-react";
import { TYPE, SP, R } from "../theme.js";
import { Button, Progress } from "../ui.jsx";
import { brandSerif } from "../brandSerif.js";
import { hueText, HeroSwitch, fmtDMY } from "../ds.jsx";
import { AiBadge, aiTokens, aiModelLabel, aiStamp } from "../aikit.jsx";
import { whileSeen } from "../quietCheck.js";
import { ClaudeAway, claudeAway } from "./ClaudeAway.jsx";
import { pktDay } from "./aiData.js";

// What a kind is called, and the group it is shown and counted in (a first and a second reading are the same thing to a person).
const GROUPS = [
  ["docs", "document", "documents"], ["media", "site photo", "site photos"], ["epdd_files", "PDD attachment", "PDD attachments"], ["pdd", "PDD", "PDDs"],
  ["pcr", "PCR", "PCRs"], ["pr", "purchase paper", "purchase papers"], ["charter", "charter", "charters"], ["brief", "project brief", "project briefs"],
  ["past_brief", "brief of an open past project", "briefs of open past projects"], ["followup", "follow-up of an open past project", "follow-ups of open past projects"],
  ["risk", "risk suggestion", "risk suggestions"], ["names", "inventory name", "inventory names"], ["briefing", "today's briefing", "today's briefing"],
];
const SAME = { pdd_first:"pdd", pcr_check:"pcr", pr_check:"pr" };
const groupOf = (what) => SAME[what] || what;
const PAPERS = ["docs", "epdd_files", "pdd", "pcr", "pr", "charter"];
const count = (n, one, many) => `${n.toLocaleString("en-US")}\u00A0${n === 1 ? one : many}`;
const cap1 = (x) => String(x || "").replace(/^./, (c) => c.toUpperCase());

const clock = (at) => aiStamp(at).slice(-5);
function dayOf(at) {
  const d = pktDay(at);
  return d === pktDay() ? "Today" : d === pktDay(new Date(Date.now() - 86400e3).toISOString()) ? "Yesterday" : fmtDMY(d).slice(0, 6);
}
const spanOf = (run) => `${dayOf(run.started_at)} ${clock(run.started_at)}${run.finished_at && clock(run.finished_at) !== clock(run.started_at)
  ? ` to ${pktDay(run.finished_at) === pktDay(run.started_at) ? "" : dayOf(run.finished_at) + " "}${clock(run.finished_at)}` : ""}`;

/** How many things these items are: one each, but a group of inventory lines counts its lines. */
const sum = (items) => items.reduce((n, i) => n + (i.n || 1), 0);

// A run that stands still: what the notice says above its reason, and when it goes on by itself (ai_check_tick in the database, every 10 minutes from 8:00).
const STOPS = {
  limit: ["The rest is read tomorrow", "It goes on tomorrow at 8:00."],
  stuck: ["Stopped for today", "It goes on tomorrow at 8:00."],
  store: ["Paused for a moment", "It goes on by itself in a few minutes."],
  credit: [null, "It tries again every hour."], key: [null, "It tries again every hour."],
};
const stopOf = (run) => STOPS[run.stopped_code] || [null, "It tries again in a few minutes."];

/** What came of a run: "34 papers read, 12 site photos read, 5 briefs updated". */
function outcome(items) {
  const n = (...k) => sum(items.filter((i) => i.ok && k.includes(groupOf(i.what)))), failed = items.filter((i) => !i.ok).length;
  const say = [[n(...PAPERS), "paper read", "papers read"], [n("media"), "site photo read", "site photos read"], [n("brief", "past_brief"), "brief updated", "briefs updated"],
    [n("followup"), "follow-up read", "follow-ups read"], [n("risk"), "risk suggested", "risks suggested"], [n("names"), "inventory name written", "inventory names written"]]
    .filter(([x]) => x).map(([x, one, many]) => count(x, one, many));
  if (n("briefing")) say.push("today's briefing written");
  if (failed) say.push(`${failed}\u00A0not read`);
  return say.length ? cap1(say.join(", ")) : "Nothing new to read";
}
/** What is waiting: [["docs", "3 documents"], …], and how much in all. */
function waitingOf(unread) {
  const w = {}; for (const [k, v] of Object.entries(unread?.waiting || {})) w[groupOf(k)] = (w[groupOf(k)] || 0) + (Number(v) || 0);
  return { total: Object.values(w).reduce((a, b) => a + b, 0), list: GROUPS.filter(([k]) => w[k]).map(([k, one, many]) => [k, count(w[k], one, many)]) };
}

const META = "id,day,by_hand,gemini,started_at,finished_at,busy_until,step,found,had,doing,cost_usd,stopped_code,stopped";
const signOf = (r) => r ? [r.id, r.step, r.finished_at, r.busy_until, r.stopped, r.cost_usd, r.had, (r.doing || []).map((x) => x.label).join("|")].join("~") : "";
const resumed = new Set();          // runs this tab has already sent on once

export function DailyCheck({ T, session, supa, isCompact, canAct, onOpenProject, onOpenPast, onFinished }) {
  const t = session.access_token;
  const [runs, setRuns] = useState(null);          // newest first, without their items; "none" when there is no such table yet
  const [unread, setUnread] = useState(null);      // null = not known, false = no such question yet
  const [items, setItems] = useState({});          // run id → its items
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState(null);      // { sign, at }: a start was sent, the row has not moved yet
  const [no, setNo] = useState(null);              // the start itself was refused: { away } or { text }
  const [open, setOpen] = useState(null);          // "left" | "read"
  const [shown, setShown] = useState(null);        // the run whose items are listed
  const [, tick] = useState(0);
  const mem = useRef({ askedAt:0, sign:"", idleSince:0 }), last = useRef(null);

  const run = Array.isArray(runs) ? runs[0] : null;
  last.current = run;

  const askUnread = useCallback(async () => {
    mem.current.askedAt = Date.now();
    try { setUnread((await supa("/rest/v1/rpc/ai_unread", { method:"POST", body:"{}" }, t)) || false); }
    catch (e) { if (e?.status === 404) setUnread(false); }      // no answer: what was known stays
  }, [supa, t]);
  const loadItems = useCallback(async (id) => {
    try { const r = await supa(`/rest/v1/ai_checks?select=items&id=eq.${id}`, {}, t); setItems((m) => ({ ...m, [id]: r?.[0]?.items || [] })); }
    catch { setItems((m) => ({ ...m, [id]: m[id] || null })); }
  }, [supa, t]);
  const load = useCallback(async () => {
    setFailed(false); askUnread();
    try { const r = await supa(`/rest/v1/ai_checks?select=${META}&order=id.desc&limit=8`, {}, t); setRuns(Array.isArray(r) ? r : []); }
    catch (e) { if (e?.status === 404) setRuns("none"); else setFailed(true); }
  }, [supa, t, askUnread]);
  useEffect(() => { load(); }, [load]);

  // At work, paused, or between two steps; a start that was just sent counts as at work until the row moves (20 s at most).
  const now = Date.now(), pending = !!asking && asking.sign === signOf(run) && now - asking.at < 20_000;
  const unfinished = !!run && !run.finished_at, busy = unfinished && Date.parse(run.busy_until) > now;
  if (!unfinished || busy || run.stopped || pending || mem.current.sign !== signOf(run)) mem.current.idleSince = 0;
  mem.current.sign = signOf(run);
  if (unfinished && !busy && !run.stopped && !pending) mem.current.idleSince ||= Date.parse(run.busy_until) || now;
  const broken = mem.current.idleSince > 0 && now - mem.current.idleSince > 60_000;      // nobody is at work on it: the chain broke
  const atWork = pending || (unfinished && !run.stopped && !broken);

  // The small question, every 5 seconds while something is going on (30 when the run stands still without a reason).
  const look = useCallback(async () => {
    const r = (await supa(`/rest/v1/ai_checks?select=${META}&order=id.desc&limit=1`, {}, t))?.[0], had = last.current;
    if (r) setRuns((list) => [r, ...(Array.isArray(list) ? list : []).filter((x) => x.id !== r.id)].slice(0, 8));
    if (signOf(r) !== signOf(had) && (r?.finished_at || r?.stopped || Date.now() - mem.current.askedAt > 15_000)) await askUnread();
    tick((n) => n + 1);
  }, [supa, t, askUnread]);
  const watching = atWork ? 5_000 : broken ? 30_000 : 0;
  useEffect(() => watching ? whileSeen(look, watching, { now:false }) : undefined, [watching, look]);

  // What came of the newest run is told from its items: fetched once it is over or paused.
  const over = !!run && !atWork;
  useEffect(() => { if (over) loadItems(run.id); }, [over, run?.id, run?.finished_at, run?.stopped, loadItems]);
  const worked = useRef(false);
  useEffect(() => { if (atWork) worked.current = true; else if (worked.current && run?.finished_at) { worked.current = false; onFinished?.(); } }, [atWork, run?.finished_at]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async (body = {}) => {
    setNo(null); setAsking({ sign:signOf(run), at:Date.now() });
    try {
      const r = await supa("/functions/v1/daily-check", { method:"POST", body:JSON.stringify(body) }, t);
      if (!r || r.ok === false) throw Object.assign(new Error(r?.error || "The check could not be started."), { body:r });
      await look();
    } catch (e) { setAsking(null); const away = claudeAway(e); setNo(away ? { away } : { text:(e?.status || e?.body) && e.message || "The check could not be started. Please try again." }); }
  };
  useEffect(() => {        // the chain broke: send it on, once for this run, always with Claude (Gemini only from its button)
    if (broken && canAct && !resumed.has(run.id)) { resumed.add(run.id); start(); }
  }, [broken, run?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const a = aiTokens(T), ink = T.textSoft || T.text;
  const card = (right, body) => (
    <section data-daily-check={atWork ? "at-work" : run?.stopped && unfinished ? "paused" : run ? "done" : "none"} aria-busy={atWork || undefined}
      style={{ minWidth:0, display:"flex", flexDirection:"column", gap:SP.md, padding: isCompact ? SP.md : SP.lg, borderRadius:R.lg, color:T.text,
        background:T.surface, border:`1px solid ${T.border}`, boxShadow:T.shadowSm }}>
      <div style={{ display:"flex", alignItems:"center", gap:SP.md, flexWrap:"wrap" }}>
        <span aria-hidden="true" style={{ width:30, height:30, borderRadius:R.sm, flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center", background:`${T.gold}1F` }}>
          <CalendarCheck size={15} color={hueText(T, T.gold)} /></span>
        <div style={{ flex:"1 1 200px", minWidth:0 }}>
          <div style={{ fontFamily:brandSerif(), fontSize:18, fontWeight:600, lineHeight:1.25 }}>Daily check</div>
          <div style={{ ...TYPE.caption, color:T.muted, marginTop:2 }}>Every day from 8:00 Claude reads what is new in the portal.</div>
        </div>
        {right}
      </div>
      {body}
    </section>);
  const checkNow = canAct && !atWork && !(unfinished && run.stopped) && !no?.away
    && <Button T={T} size="sm" variant="ghost" icon={Play} onClick={() => start()} data-check-now="" style={{ minHeight: isCompact ? 40 : 32 }}>Check now</Button>;
  const refused = no && (no.away
    ? <ClaudeAway T={T} no={no.away} onRetry={() => start()} onGemini={() => start({ gemini:true })} />
    : <div role="status" data-check-refused="" style={{ ...TYPE.bodySm, color:hueText(T, T.warning) }}>{no.text}</div>);

  if (failed && !run) return card(<Button T={T} size="sm" variant="ghost" icon={RefreshCw} onClick={load}>Try again</Button>,
    <div style={{ ...TYPE.bodySm, color:T.muted }}>The daily check could not load right now.</div>);
  if (!runs) return card(null, <div style={{ ...TYPE.bodySm, color:T.muted, minHeight: isCompact ? 60 : 84 }}>Loading…</div>);
  if (!run || unread === false) return card(runs !== "none" && unread !== false && checkNow,
    <>{refused}{atWork ? <Working T={T} label="Starting" /> : <div data-check-none="" style={{ ...TYPE.bodySm, color:ink }}>The first daily check runs tomorrow at 8:00.</div>}</>);

  const wait = waitingOf(unread), left = unread?.left || [], its = items[run.id];
  const read = run.had || 0, [stopTitle, goesOn] = stopOf(run);
  const doing = (run.doing || [])[0], paused = unfinished && !atWork;
  const makers = [...new Set((its || []).map((i) => i.by).filter(Boolean).map(aiModelLabel))];
  const print = [atWork ? run.gemini && "Gemini is reading, as asked" : makers.join(" and "), Number(run.cost_usd) > 0 && `cost $${Number(run.cost_usd).toFixed(2)}`, run.by_hand ? "started by hand" : null,
    unread?.videos > 0 && `${count(unread.videos, "site video is", "site videos are")} not read, only photos`].filter(Boolean).join(" · ");

  const tile = (label, main, sub, more, props) => (
    <div {...props} style={{ minWidth:0, padding:`${SP.md}px`, borderRadius:R.md, background:T.surfaceRaised, border:`1px solid ${T.border}`, display:"flex", flexDirection:"column", gap:3 }}>
      <span style={{ ...TYPE.label, color:T.muted }}>{label}</span>
      <span style={{ ...TYPE.h3, fontSize:15, color:T.text, overflowWrap:"anywhere" }}>{main}</span>
      {sub && <span style={{ ...TYPE.bodySm, color:ink, overflowWrap:"anywhere" }}>{sub}</span>}
      {more}
    </div>);
  const toggle = (k, label, attr, onOpen) => (
    <button type="button" className="pmo-focusable" aria-expanded={open === k} {...{ [attr]:"" }} onClick={() => { if (open !== k) onOpen?.(); setOpen(open === k ? null : k); }}
      style={{ alignSelf:"flex-start", background:"none", border:"none", cursor:"pointer", padding:0, minHeight: isCompact ? 40 : 22, color:a.goldInk, ...TYPE.bodySm, fontWeight:600, display:"inline-flex", alignItems:"center", gap:4 }}>
      {label}<ChevronDown size={13} aria-hidden="true" style={{ transform: open === k ? "rotate(180deg)" : "none", transition:"transform .2s" }} /></button>);
  const pick = Array.isArray(runs) ? runs.find((r) => r.id === shown) || run : run;
  const openRead = () => { const id = pick.id; if (!items[id] || (id === run.id && unfinished)) loadItems(id); };

  return card(checkNow || null, <>
    <div style={{ display:"grid", gap:SP.sm, gridTemplateColumns: isCompact ? "minmax(0,1fr)" : "repeat(3, minmax(0,1fr))" }}>
      {atWork
        ? tile(pending && !busy ? "Starting" : `At work since ${clock(run.started_at)}`, <Working T={T} label={pending && !busy ? "The check is starting" : `${read.toLocaleString("en-US")} of ${count(run.found || 0, "item", "items")} done`} />,
            null, <>
              <span style={{ display:"block", margin:"4px 0 2px" }}><Progress T={T} value={pending && !busy ? 0 : read} max={run.found || 1} color={T.gold} height={5} /></span>
              <span data-check-doing="" title={doing ? [doing.label, doing.project].filter(Boolean).join(" · ") : undefined}
                style={{ ...TYPE.bodySm, color:ink, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                {doing && !pending ? <>Now: {doing.label}{doing.project ? ` · ${doing.project}` : ""}{run.doing.length > 1 ? ` and ${run.doing.length - 1} more` : ""}</> : "The work goes on when this page is closed."}</span></>,
            { "data-check-last":"" })
        : tile(paused ? "Paused" : "Last check", spanOf(run),
            paused ? `${read.toLocaleString("en-US")} of ${count(run.found || 0, "item", "items")} done. ${goesOn}`
              : its ? outcome(its) : its === null ? "What was read could not load." : "…", null, { "data-check-last":"" })}
      {tile("Still waiting", !unread ? "Not known right now" : wait.total ? count(wait.total, "item", "items") : left.length ? "Everything else is read" : "Everything is read",
        wait.list.map(([, x]) => x).join(", "), null, { "data-check-waiting":"" })}
      {tile("Cannot be read", !unread ? "Not known right now" : left.length ? count(left.length, "item", "items") : "None", null,
        left.length > 0 && toggle("left", open === "left" ? "Hide them" : "Which, and why", "data-check-left-toggle"), { "data-check-left":"" })}
    </div>

    {paused && run.stopped && !no?.away && <div>
      <ClaudeAway T={T} no={{ title:stopTitle || (run.gemini ? "Gemini did not answer either" : "Claude is unavailable right now"), reason:run.stopped, unavailable:!stopTitle, gemini:!stopTitle || run.stopped_code === "limit" }}
        onRetry={canAct ? () => start() : undefined} onGemini={canAct ? () => start({ gemini:true }) : undefined} />
      {canAct && (!stopTitle || run.stopped_code === "limit") && <div style={{ ...TYPE.caption, color:T.muted, marginTop:6 }}>Here, “Use Gemini” reads what nobody has read yet. Claude reads it again later, so it stays in the list.</div>}
    </div>}
    {refused}

    {open === "left" && left.length > 0 && <List T={T}>
      {left.map((x, i) => <Line key={i} T={T} isCompact={isCompact} x={x} onOpenProject={onOpenProject} onOpenPast={onOpenPast}
        under={[x.why, x.again && "It is tried again tomorrow."].filter(Boolean).join(" ")} />)}
    </List>}

    <div style={{ display:"flex", alignItems:"center", gap:SP.md, flexWrap:"wrap", justifyContent:"space-between" }}>
      {toggle("read", open === "read" ? "Hide what was read" : "What was read", "data-check-read-toggle", openRead)}
      {print && <span data-check-print="" style={{ ...TYPE.caption, color:T.muted, display:"inline-flex", alignItems:"center", gap:6, minWidth:0 }}><AiBadge T={T} live={false} /><span>{print}</span></span>}
    </div>
    {open === "read" && <div data-check-read="" style={{ display:"flex", flexDirection:"column", gap:SP.md, minWidth:0 }}>
      {runs.length > 1 && <div><HeroSwitch T={T} onDark={false} size="sm" value={pick.id} data-check-runs="" onChange={(id) => { setShown(id); if (!items[id]) loadItems(id); }}
        items={runs.slice(0, isCompact ? 4 : 6).map((r) => [r.id, `${dayOf(r.started_at)} ${clock(r.started_at)}`])} /></div>}
      {items[pick.id] === undefined ? <div style={{ ...TYPE.bodySm, color:T.muted }}>Loading…</div>
        : items[pick.id] === null ? <div style={{ ...TYPE.bodySm, color:T.muted }}>This list could not load right now.</div>
        : <ReadList key={pick.id} T={T} items={items[pick.id]} isCompact={isCompact} onOpenProject={onOpenProject} onOpenPast={onOpenPast} />}
    </div>}
  </>);
}

const Working = ({ T, label }) => <span role="status" style={{ "--ai-gold":T.gold }}>{label}<span className="ai-dots" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span></span>;

const List = ({ T, children }) => <ul style={{ listStyle:"none", margin:0, padding:0, border:`1px solid ${T.border}`, borderRadius:R.md, overflow:"hidden", minWidth:0 }}>{children}</ul>;

/** One paper: its name, its project (opens it), and a line below when there is something to say. */
function Line({ T, x, isCompact, under, right, onOpenProject, onOpenPast }) {
  const go = x.project_id ? onOpenProject && (() => onOpenProject(x.project_id)) : x.past_project_id ? onOpenPast && (() => onOpenPast(x.past_project_id)) : null;
  return (
    <li data-check-line="" style={{ padding:`${SP.sm}px ${SP.md}px`, borderTop:`1px solid ${T.border}`, marginTop:-1, minWidth:0 }}>
      <div style={{ display:"grid", gap: isCompact ? 2 : SP.md, alignItems:"center", gridTemplateColumns: isCompact ? "minmax(0,1fr)" : "minmax(0,1fr) minmax(0,1fr)" }}>
        <span style={{ ...TYPE.bodySm, color:T.text, fontWeight:500, overflowWrap:"anywhere" }}>{x.label || "—"}{right}</span>
        {x.project && (go
          ? <button type="button" onClick={go} className="pmo-focusable" data-check-project="" style={{ justifySelf:"start", maxWidth:"100%", display:"inline-flex", alignItems:"center", gap:6, textAlign:"left",
              background:"none", border:"none", padding:0, minHeight: isCompact ? 36 : 22, cursor:"pointer", ...TYPE.bodySm, color:hueText(T, T.blueBright || T.blue) }}>
              <FolderOpen size={12} aria-hidden="true" style={{ flexShrink:0 }} /><span style={{ overflowWrap:"anywhere" }}>{x.project}</span></button>
          : <span style={{ ...TYPE.bodySm, color:T.muted, overflowWrap:"anywhere" }}>{x.project}</span>)}
      </div>
      {under && <div style={{ ...TYPE.bodySm, color:T.muted, marginTop:2, overflowWrap:"anywhere" }}>{under}</div>}
    </li>);
}

function ReadList({ T, items, isCompact, onOpenProject, onOpenPast }) {
  const [all, setAll] = useState({});
  if (!items.length) return <div style={{ ...TYPE.bodySm, color:T.muted }}>Nothing new was found that time.</div>;
  const newest = [...items].reverse();      // they are added as they are read
  const known = new Set(GROUPS.map(([k]) => k)), groups = [...GROUPS, ["other", "other item", "other items"]];
  return groups.map(([k, one, many]) => {
    const list = newest.filter((i) => (known.has(groupOf(i.what)) ? groupOf(i.what) : "other") === k);
    if (!list.length) return null;
    const rows = all[k] ? list : list.slice(0, 5);
    return (
      <div key={k} data-check-group={k} style={{ minWidth:0 }}>
        <div style={{ ...TYPE.label, color:T.muted, marginBottom:6 }}>{k === "briefing" ? "Today's briefing" : `${many} · ${sum(list).toLocaleString("en-US")}`}</div>
        <List T={T}>
          {rows.map((x, i) => <Line key={i} T={T} x={x} isCompact={isCompact} onOpenProject={onOpenProject} onOpenPast={onOpenPast}
            right={x.ok && x.diff > 0 ? <span style={{ color:hueText(T, T.warning), fontWeight:600 }}>{` · ${count(x.diff, "difference", "differences")}, see Paper checks`}</span> : null}
            under={x.ok ? null : `Not read. ${x.why || ""}`.trim()} />)}
        </List>
        {list.length > rows.length && <Button T={T} size="sm" variant="subtle" icon={ChevronDown} onClick={() => setAll((m) => ({ ...m, [k]:true }))}
          style={{ marginTop:4, minHeight: isCompact ? 40 : undefined }}>Show all {list.length}</Button>}
      </div>);
  });
}
