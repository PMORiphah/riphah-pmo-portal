// The PMO's start screen: the film's title page. The title and one strong Start button at the left; at the right the great arch, in whose opening the portal really
// plays its silent rehearsal, small and fast, while the arch's gold light climbs with it from both feet to the tip. Everything the presenter may want to look into
// (checks and notes, voice, what will be said) stands on the glass desk at the foot and opens beside the title, never over it. Start stays disabled until every
// rule holds; pressing it is also the gesture the browser wants before speech.
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, ChevronRight, Loader2, Mic, Play, RefreshCw, Volume2, VolumeX, X } from "lucide-react";
import { useArtCss } from "./artCss.js";
import { archPath } from "./artStill.js";
import { progress, useSet, useSetOff } from "./artSet.js";
import { Crest } from "./Crest.jsx";
import { Z } from "./look.js";
import { fmtClock } from "./clock.js";
import { LIMIT } from "./engine.js";

const TICK = { ok: ["#5BE3BE", Check], fail: ["#FF9DB0", AlertTriangle], warn: ["#FFCE80", AlertTriangle], wait: ["#F3C679", Loader2] };
export const Tick = ({ status, size = 16 }) => { const [color, Icon] = TICK[status] || TICK.wait; return <Icon size={size} color={color} strokeWidth={2.6} className={status === "wait" ? "sa-spin" : undefined} aria-label={status === "ok" ? "done" : status === "wait" ? "running" : status === "warn" ? "to look at" : "failed"} />; };
/** How far the rehearsal has come (0 to 1), read from its own words ("scene 7 of 19"). */
export const far = (check) => { if (!check || check.status !== "wait") return 1; const m = /(\d+) of (\d+)/.exec(check.detail || ""); return m ? Math.max(0.03, (m[1] - 1) / m[2]) : 0.03; };

/** The six chapters on one line, each with its small arch and its start time. */
export function Track({ chapters, u }) {
  return (
    <ol className="sa-track sa-up" style={{ animationDelay: ".45s" }}>
      {chapters.map((c) => (
        <li key={c.n}>
          <svg width={24 * u} height={34 * u} viewBox="0 0 24 34" aria-hidden="true"><path d={archPath(12, 10, 1.45, 32)} fill="#0A1F42" stroke="#F3C679" strokeWidth="1.6" /><text x="12" y="25" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFE2A8" fontFamily="Inter">{c.n}</text></svg>
          <small>{fmtClock(c.start)}</small><span>{c.title}</span>
        </li>
      ))}
    </ol>
  );
}

/** What stands in the arch above the small portal: how the rehearsal goes, then the crest. */
export function Dome({ at, share, ready, text }) {
  const { arch, pane } = at, top = arch.tip + arch.half * 0.42, k = arch.half / 245;
  return (
    <div className="sa-dome sa-in" style={{ left: arch.x - arch.half * 0.8, width: arch.half * 1.6, top, height: pane.y - top - 6 * k }}>
      <Crest height={(ready ? 148 : 112) * k} style={{ transition: "height .5s ease, width .5s ease" }} />
      <div className="sa-serif" style={{ marginTop: 12 * k, fontSize: 31 * k }}>{ready ? "Ready" : share < 1 ? "Rehearsing" : "Almost ready"}</div>
      {!ready && share < 1 && <div style={{ marginTop: 5 * k, fontSize: Math.max(13, 15.5 * k), fontWeight: 500, color: "var(--soft)" }}>{text ? text[0].toUpperCase() + text.slice(1) : ""}</div>}
    </div>
  );
}

function Sheet({ title, onClose, at, children }) {
  return (
    <aside className="sa-sheet" aria-label={title} style={{ top: 34 * at.u, bottom: at.foot + 74 * Math.max(at.u, 0.9) + 14 * at.u }}>
      <header><h2 className="sa-serif">{title}</h2><button type="button" className="sa-glass" style={{ padding: 0, width: 40, justifyContent: "center" }} aria-label="Close this panel" onClick={onClose}><X size={18} /></button></header>
      <div>{children}</div>
    </aside>
  );
}
const Line = ({ tone, children }) => <div role="listitem" {...(tone === "bad" ? { "aria-live": "assertive" } : null)}><Tick status={tone === "bad" ? "fail" : tone === "warn" ? "warn" : "ok"} /><span>{children}</span></div>;
const SHORT = { isolation: "Isolation", snapshot: "Snapshot", rehearsal: "Rehearsal", portal: "Dashboard", media: "Photos", videos: "Videos", voice: "Voice" };

export function BeginScreen({ leaving, again, data: d, voice: v, onStart, onRefresh }) {
  useArtCss(); useSetOff(leaving); const at = useSet("start"), start = useRef(null), { u } = at, [open, setOpen] = useState(null), ready = !!d.startable || leaving;
  const reh = d.checks.find((c) => c.key === "rehearsal"), share = far(reh), notes = d.rehearsal?.notes || [], count = d.notices.length + notes.length, look = d.checks.filter((c) => c.status === "warn").length;
  const bad = d.checks.some((c) => c.status === "fail") || [...notes, ...d.notices].some((t) => t.tone === "bad");
  useEffect(() => { progress(share); }, [share]);
  useEffect(() => { if (ready) start.current?.focus({ preventScroll: true }); }, [ready]);
  useEffect(() => { if (bad) setOpen("checks"); }, [bad]);
  useEffect(() => { if (v.result && v.result.wpm < 135) setOpen("voice"); }, [v.result]);   // a slow voice: say so
  useEffect(() => { const esc = (e) => { if (e.key === "Escape") setOpen(null); }; window.addEventListener("keydown", esc, true); return () => window.removeEventListener("keydown", esc, true); }, []);   // added before SimRoot's own, which swallows Escape here
  const toggle = (k) => () => setOpen((o) => (o === k ? null : k)), test = v.available && v.on, p = d.projected, refused = d.fresh && d.fresh.state !== "ok";
  return (
    <div className="sa" data-sim-ui="begin" onKeyDown={(e) => e.stopPropagation()} style={{ zIndex: Z.veil, "--u": u, opacity: leaving ? 0 : 1, transition: "opacity .24s ease-out", animation: again && !leaving ? "saIn .4s ease-out .85s backwards" : undefined, pointerEvents: leaving ? "none" : "auto" }}>
      <div data-stage-slot="1" className="sa-pane" data-veil={ready ? undefined : ""} style={{ position: "absolute", left: at.pane.x, top: at.pane.y, width: at.pane.w, height: at.pane.h }} />
      <Dome at={at} share={share} ready={ready} text={reh?.detail} />

      <main className="sa-main" style={{ bottom: at.h - at.floor, paddingTop: 14 * u }}>
        <div className="sa-brand sa-up"><Crest whole height={50 * u} />Riphah International University</div>
        <h1 className="sa-serif sa-up" style={{ animationDelay: ".08s" }}>PMO Portal <span className="sa-gold">Simulation</span></h1>
        <p className="sa-when sa-up" data-sim-ui="as-of" style={{ animationDelay: ".2s" }}>Live portal data as of <b>{d.hhmm} PKT</b>{d.ageMin != null && ` (${d.ageMin} min ago)`}{d.code && <> · Snapshot <b>{d.code}</b></>}</p>
        <p className="sa-what sa-up" style={{ animationDelay: ".26s" }}>The assistant presents the portal on this data, read-only, in under {fmtClock(LIMIT)}. Nothing is changed or sent.{d.photosText && <> {d.photosText}</>}</p>
        {refused && <p className="sa-say" data-sim-ui="freshness" data-tone={d.fresh.state === "refused" ? "bad" : undefined} role={d.fresh.state === "refused" ? "alert" : "note"} style={{ flex: "none", marginTop: 10 * u, display: "flex", gap: 8, color: d.fresh.state === "refused" ? undefined : "#FFDFA2" }}><AlertTriangle size={17} style={{ flex: "none", marginTop: 2 }} />{d.fresh.text}</p>}
        <div className="sa-go sa-up" style={{ animationDelay: ".34s" }}>
          <button ref={start} type="button" className="sa-start" data-sim-start="" disabled={!ready} onClick={onStart}>{!ready && <i style={{ transform: `scaleX(${share})` }} />}<Play size={22 * u} fill="currentColor" strokeWidth={0} /> Start</button>
          {test && <button type="button" className="sa-glass" data-sim-test-voice="" data-call={!v.result && share === 1 ? "" : undefined} onClick={v.test} disabled={v.testing}><Mic size={16} />{v.testing ? "Speaking…" : "Test voice"}</button>}
          <span className="sa-say" role="status" data-tone={d.refreshError || d.startReasonTone === "bad" ? "bad" : undefined}>{d.refreshError || (ready ? `Ready. The ${fmtClock(LIMIT)} clock starts on Start.` : d.startReason)}</span>
        </div>
        <Track chapters={d.chapters} u={u} />
        <p className="sa-fine sa-up" data-sim-ui="projected" style={{ animationDelay: ".52s" }}>
          {!p ? "Projected time: after the rehearsal." : p.voice ? <>Projected <b>{fmtClock(p.voice.total)}</b> with this voice ({p.voice.wpm} words a minute{p.voice.short ? `, ${p.voice.short} scene${p.voice.short === 1 ? "" : "s"} on short lines` : ""}) · limit {fmtClock(LIMIT)}<br />{fmtClock(p.at135)} at 135 words a minute · {fmtClock(p.at150)} at 150</>
            : <>Projected <b>{fmtClock(p.at135)}</b> at 135 words a minute · {fmtClock(p.at150)} at 150 · limit {fmtClock(LIMIT)}</>}
          <br />Space pauses · ← → scenes · C chapters · Home restarts · Esc exits
        </p>
      </main>

      <footer className="sa-desk sa-up" style={{ bottom: at.foot + 6, animationDelay: ".55s" }}>
        <button type="button" className="sa-checks" data-sim-ui="details-toggle" aria-expanded={open === "checks"} onClick={toggle("checks")}>
          <span className="sa-ticks">{d.checks.map((c) => <span key={c.key} title={`${c.label}${c.detail ? ` · ${c.detail}` : ""}`}><Tick status={c.status} /><i>{SHORT[c.key] || c.label}</i></span>)}</span>
          <b>{count ? `${count} note${count === 1 ? "" : "s"}` : look ? `${look} to look at` : "Details"}<ChevronRight size={15} /></b>
        </button>
        <div className="sa-row">
          <button type="button" className="sa-glass" aria-expanded={open === "voice"} onClick={toggle("voice")}>{v.available && v.on ? <Volume2 size={16} /> : <VolumeX size={16} />}{v.loading ? "Voice" : !v.available || !v.on ? "Captions only" : "Voice on"}</button>
          <button type="button" className="sa-glass" aria-expanded={open === "lines"} onClick={toggle("lines")}>What it will say</button>
          <button type="button" className="sa-glass" data-sim-refresh="" onClick={onRefresh} disabled={d.refreshing || !d.canRefresh}><RefreshCw size={15} className={d.refreshing ? "sa-spin" : undefined} />{d.refreshing ? "Reading the portal again…" : "Refresh data"}</button>
        </div>
      </footer>

      {open === "checks" && <Sheet title={bad ? "Something needs a look" : ready ? "Ready" : "Rehearsal"} onClose={() => setOpen(null)} at={at}>
        <div data-sim-ui="rehearsal" role="list">{d.checks.map((c) => <div role="listitem" key={c.key}><Tick status={c.status} /><span>{c.label}{c.detail && <em> · {c.detail}</em>}</span></div>)}{notes.map((t, i) => <Line key={i} tone={t.tone}>{t.text}</Line>)}</div>
        {d.notices.length > 0 && <><h3>For the presenter</h3><div data-sim-ui="notices" role="list">{d.notices.map((t, i) => <Line key={i} tone={t.tone}>{t.text}</Line>)}</div></>}
      </Sheet>}
      {open === "voice" && <Sheet title="Voice" onClose={() => setOpen(null)} at={at}><Voices v={v} /></Sheet>}
      {open === "lines" && <Sheet title="What the assistant will say" onClose={() => setOpen(null)} at={at}>
        <ol data-sim-ui="lines">{d.captions.map((c, i) => <li key={c.id} style={{ display: "flex", gap: 12, padding: "7px 0" }}><em style={{ flex: "none", width: 24, textAlign: "right" }}>{i + 1}</em><span>{c.left ? <em>Left out: {c.caption}</em> : c.caption}{c.note && <em> · {c.note}</em>}</span></li>)}</ol>
      </Sheet>}
    </div>
  );
}

const arrows = (e) => { const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], all = [...e.currentTarget.children]; if (!by) return; e.preventDefault(); const n = all[(all.indexOf(document.activeElement) + by + all.length) % all.length]; n.focus(); n.click(); };

function Voices({ v }) {
  if (!v.available) return <p role="note">{v.loading ? "Looking for an on-device voice…" : <>No on-device English voice was found on this computer, so the run shows <b>captions only</b>. Network voices (Google, Microsoft Online) are never used: they would send the text away.</>}</p>;
  return (
    <>
      <button type="button" role="switch" aria-checked={v.on} className="sa-voice" onClick={() => v.setOn(!v.on)}><span className="sa-knob" />{v.on ? "Voice on" : "Voice off · captions only"}</button>
      {v.on && <>
        <h3>On this computer</h3>
        <div role="radiogroup" aria-label="Voice" onKeyDown={arrows}>{v.list.map((x) => <button type="button" role="radio" key={x.name} aria-checked={x.name === v.name} tabIndex={x.name === v.name ? 0 : -1} className="sa-voice" onClick={() => v.choose(x.name)}><i />{x.name}<small>{x.lang}</small></button>)}</div>
        <p style={{ marginTop: 14 }}>{v.result ? <><b>{v.result.name}</b> · {v.result.wpm} words a minute</> : <>Press <b>Test voice</b> before Start: it measures the voice's speed.</>}</p>
        {v.result && v.result.wpm < 135 && <p role="alert" style={{ marginTop: 6, color: "#FFDFA2" }}>Slower than 135 words a minute. The run speeds it up by up to 15 % and uses shorter lines if it still runs late; a faster voice is better if one is listed.</p>}
      </>}
    </>
  );
}
