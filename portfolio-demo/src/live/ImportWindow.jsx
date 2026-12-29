// The visitor's own project list: choose a file, see how it is read, decide what happens to the sample projects, import.
// A build rule (rules/live.mjs) puts this window in the place of the portal's own import. Everything is read in the browser.
import { useEffect, useRef, useState } from "react";
import { Upload, FileSpreadsheet, AlertTriangle, ArrowRight, Check, CheckCircle2, ChevronDown, CircleSlash, Columns3, Download, LayoutDashboard, ListChecks, Lock, MapPin, Plus, RefreshCw, Sparkles, Trash2, UserRound, Coins, Building2 } from "lucide-react";
import { TYPE, SP, R, BRAND, DATA, STAGE_META, MOTION } from "../../../src/theme.js";
import { Button, Modal, useViewport } from "../../../src/ui.jsx";
import { StageDots } from "../../../src/ds.jsx";
import { CURRENCIES, SITE_WORDS, MANAGER_WORDS, compact, loadBrand } from "../demoBrand.js";
import { BUDGET, key } from "./vocabulary.js";
import { columnReader } from "./columns.js";
import { readList } from "./readFile.js";
import { planImport } from "./planImport.js";
import { saveImport } from "./saveImport.js";
import { importLines, asTyped, FIELD_NAMES, PRIORITY_NAMES } from "./importText.js";
import { sampleList, templateList, SAMPLE_NAME } from "./sampleFiles.js";
import { lateByImport, hangingOn, isSample, sampleManager } from "./ownData.js";
import { CHOICES } from "./projectValues.js";
import { track } from "../demoAnalytics.js";

const BIGGEST_FILE = 20 * 1048576, FIRST_ROWS = 5, MOST_ROWS = 60, NOTE = "A snapshot of today’s portfolio is saved first. The Activity Log can bring it back.";
const num = (n) => Number(n || 0).toLocaleString("en"), count = (n, one, many = one + "s") => `${num(n)} ${n === 1 ? one : many}`;
const stageLabel = (stage) => STAGE_META[stage]?.label || stage;
const plain = (field, v) => v == null || v === "" ? "empty" : typeof v === "boolean" ? (v ? "Yes" : "No") : field === "workflow_stage" ? stageLabel(v) : field === "priority" ? PRIORITY_NAMES[v] || v
  : field === "pct_complete" ? `${v}%` : typeof v === "number" ? compact(v) : /^\d{4}-\d\d-\d\d$/.test(v) ? new Date(v + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : asTyped(String(v).length > 40 ? String(v).slice(0, 38) + "…" : v);
const giveFile = (buffer, name) => {
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.oasis.opendocument.spreadsheet" })), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};

const CSS = `
.di-in{animation:di-in .34s cubic-bezier(.2,.8,.3,1) both}
@keyframes di-in{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:none}}
.di-pop{animation:di-pop .5s cubic-bezier(.2,1.3,.4,1) both}
@keyframes di-pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
.di-ring{animation:di-ring 1.1s ease-out .15s both}
@keyframes di-ring{from{opacity:.7;transform:scale(.7)}to{opacity:0;transform:scale(1.9)}}
.di-drop{transition:border-color ${MOTION.fast},background ${MOTION.fast}}
.di-drop .di-lift{transition:transform .3s cubic-bezier(.2,.8,.3,1)}
@media (hover:hover){.di-drop:hover .di-lift{transform:translateY(-3px)}}
.di-spin{animation:di-spin .9s linear infinite}
@keyframes di-spin{to{transform:rotate(360deg)}}
.di-bar{transition:width .35s cubic-bezier(.2,.8,.3,1)}
@media (prefers-reduced-motion:reduce){.di-in,.di-pop,.di-ring,.di-spin{animation:none}.di-ring{opacity:0}.di-drop .di-lift,.di-bar{transition:none}}
`;

/** What the portal holds now: the plan compares the list with it. */
async function readPortal(supa, token) {
  const get = (path) => supa("/rest/v1/" + path, {}, token), tables = CHOICES.map(([table]) => table);
  const [projects, managers, assignments, imports, ...lists] = await Promise.all([get("projects?select=*"), get("user_profiles?select=id,full_name,role&role=eq.project_manager"), get("project_assignments?select=project_id,user_id"),
    get("activity_log?select=details&action=eq.import&entity_type=eq.projects"), ...tables.map((t) => get(`${t}?select=id,name&order=name`))]);
  return { projects, managers, assignments, lookups: Object.fromEntries(tables.map((t, i) => [t, lists[i]])), late: lateByImport(imports) };
}

/** The visitor's own words for a place and a manager ("Make it yours") are headings the reader knows. */
function wordsOf(brand) {
  const mine = new Map(), add = (words, field) => (words || []).forEach((w) => mine.set(key(w), field));
  add(SITE_WORDS[brand.site], "campus"); add(MANAGER_WORDS[brand.manager], "manager");
  return mine;
}

export function DemoImport({ T, session, onImported, onClose, kit }) {
  const vp = useViewport(), phone = vp.isMobile;
  const [step, setStep] = useState("pick");                    // pick → reading → preview → saving → done
  const [error, setError] = useState("");
  const [file, setFile] = useState(null);                      // { name, buffer, sample }
  const [how, setHow] = useState({});                          // what the visitor corrected: { scale, dayFirst }
  const [plan, setPlan] = useState(null);
  const [keep, setKeep] = useState(false);
  const [progress, setProgress] = useState({ text: "", percent: 0 });
  const [result, setResult] = useState(null);
  const input = useRef(null), portal = useRef(null), alive = useRef(true), body = useRef(null);
  const brand = loadBrand(), currency = CURRENCIES[brand.currency] ? brand.currency : "PKR";
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { body.current?.closest(".pmo-scroll")?.scrollTo?.({ top: 0 }); }, [step]);

  const read = async (list, fixes) => {
    const XLSX = await kit.loadXLSX();
    portal.current ||= await readPortal(kit.supa, session.access_token);
    const columns = columnReader({ portalColumns: kit.EXCEL_COLS, portalNames: kit.EXCEL_COL_LOOKUP, currency, mine: wordsOf(brand) });
    const found = readList(list.buffer, { XLSX, columns, currency, rates: CURRENCIES, ...fixes });
    if (found.error) return found;
    return planImport(found, portal.current, { isSample, today: new Date().toISOString().slice(0, 10), stageLabel, months: kit.calcDurationMonths, setByHand: (p) => !portal.current.late.has(p.id) });
  };
  const open = async (name, getBuffer, sample = false) => {
    setError(""); setHow({}); setFile({ name, sample }); setStep("reading");
    const from = performance.now();
    try {
      const list = { name, sample, buffer: await getBuffer() }, next = await read(list, {});
      await new Promise((ok) => setTimeout(ok, Math.max(0, 450 - (performance.now() - from))));      // long enough to be seen, not longer
      if (!alive.current) return;
      if (next.error) { setError(next.error); setStep("pick"); return; }
      const hits = next.updated + next.unchanged;
      setKeep(hits > next.added && next.gone.length > hits);     // a few known projects: an update of these, the others stay
      setFile(list); setPlan(next); setStep("preview");
    } catch (e) {
      console.warn("import:", e);
      if (alive.current) { setError("This file could not be read. Save it as an Excel workbook (.xlsx) or as CSV, and choose it again."); setStep("pick"); }
    }
  };
  const pick = (f) => {
    if (!f) return;
    if (f.size > BIGGEST_FILE) { setError(`“${asTyped(f.name)}” is larger than 20 MB. A project list is usually far smaller: save only that sheet and choose it again.`); return; }
    open(f.name, () => f.arrayBuffer());
  };
  const correct = async (fix) => { const next = { ...how, ...fix }; setHow(next); const again = await read(file, next); if (!again.error && alive.current) setPlan(again); };
  const back = () => { setPlan(null); setFile(null); setError(""); setStep("pick"); };

  const save = async () => {
    setError(""); setStep("saving"); setProgress({ text: "", percent: 1 });
    try {
      const done = await saveImport(plan, { supa: kit.supa, session, lookups: portal.current.lookups, fileName: file.name, keepOthers: keep, onStep: (text, percent) => alive.current && setProgress({ text, percent }) });
      track("feature_used", { feature: "own_list_imported", type: file?.sample ? "example" : /\.(csv|tsv|txt)$/i.test(file?.name || "") ? "csv" : "xlsx" });      // never its content, nor its name
      if (alive.current) { setResult(done); setStep("done"); }
    } catch (e) {
      console.warn("import:", e);
      if (alive.current) { setError(`The import stopped: ${e?.message || "something went wrong"}. Nothing was lost: the snapshot from before stands in the Activity Log.`); setStep("preview"); }
    }
  };
  const leave = (then) => { onImported(); then?.(); };

  const shared = { T, phone, currency }, total = plan ? plan.rows.length : 0, act = plan ? plan.added + plan.updated + (keep ? 0 : plan.gone.length) : 0;
  const footer = step === "preview" ? (
    <>
      {!phone && <span style={{ ...TYPE.caption, color: T.muted, marginRight: "auto", alignSelf: "center", minWidth: 0 }}>{NOTE}</span>}
      <Button T={T} variant="ghost" onClick={back}>Choose another list</Button>
      <Button T={T} variant="primary" icon={Upload} disabled={!act} onClick={save}>{act ? `Import ${count(total, "project")}` : "Nothing to import"}</Button>
    </>
  ) : step === "done" ? (
    <>
      <Button T={T} variant="ghost" onClick={() => leave()}>View projects</Button>
      <Button T={T} variant="primary" icon={LayoutDashboard} onClick={() => leave(() => window.__DEMO__?.nav?.setPage("cmd"))}>Open the dashboard</Button>
    </>
  ) : <Button T={T} variant="ghost" onClick={onClose} disabled={step === "saving"}>Cancel</Button>;

  return (
    <Modal T={T} title={step === "done" ? "Your list is in the portal" : "Import projects"} sub={step === "pick" || step === "reading" ? "Bring your own list and see the whole portal work on it" : step === "done" ? null : <>{asTyped(file?.name)} · {count(total, "project")} found{file?.sample ? " · a sample made for this demo" : ""}</>}
      icon={FileSpreadsheet} isMobile={phone} width={step === "preview" || step === "saving" ? 900 : 640} footer={footer} closeOnOutside={step === "pick"}
      onClose={step === "saving" ? undefined : step === "done" ? () => leave() : onClose} data-demo-import={step}>
      <style>{CSS}</style>
      <div ref={body} style={{ display: "flex", flexDirection: "column", gap: SP.lg, fontFamily: TYPE.body.fontFamily }}>
        {error && <Notice T={T} color={DATA.danger} icon={AlertTriangle} role="alert">{error}</Notice>}
        {(step === "pick" || step === "reading") && <PickStep {...shared} busy={step === "reading"} file={file} input={input} pick={pick} onSample={() => open(SAMPLE_NAME, sampleList, true)} />}
        {(step === "preview" || step === "saving") && plan && (
          <Preview {...shared} plan={plan} file={file} keep={keep} setKeep={setKeep} correct={correct} saving={step === "saving" ? progress : null} />
        )}
        {step === "done" && <DoneStep {...shared} plan={plan} keep={keep} result={result} />}
      </div>
    </Modal>
  );
}

// ── small parts ──
function Notice({ T, color, icon: Icon, children, ...rest }) {
  return (
    <div {...rest} style={{ display: "flex", gap: 10, padding: "11px 14px", borderRadius: R.md, background: `${color}14`, border: `1px solid ${color}55`, color: T.text, fontSize: 13, lineHeight: 1.55 }}>
      <Icon size={16} color={T.textOf(color)} style={{ flexShrink: 0, marginTop: 2 }} /><div style={{ minWidth: 0, overflowWrap: "anywhere" }}>{children}</div>
    </div>
  );
}
const Title = ({ T, icon: Icon, children, right }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 24 }}>
    {Icon && <Icon size={15} color={T.textOf(BRAND.gold)} style={{ flexShrink: 0 }} />}
    <h3 style={{ ...TYPE.h3, fontSize: 14, margin: 0, color: T.text }}>{children}</h3>
    {right && <div style={{ marginLeft: "auto", minWidth: 0 }}>{right}</div>}
  </div>
);
const card = (T) => ({ border: `1px solid ${T.border}`, borderRadius: R.md, background: T.card2, minWidth: 0 });
const more = (T) => ({ display: "inline-flex", alignItems: "center", gap: 5, minHeight: 36, padding: "0 10px", marginLeft: -10, border: "none", borderRadius: R.sm, background: "none", color: T.textOf(BRAND.blueBright), font: `600 12.5px ${TYPE.body.fontFamily}`, cursor: "pointer" });

// ── step 1: choose ──
function PickStep({ T, phone, currency, busy, file, input, pick, onSample }) {
  const [over, setOver] = useState(false), blue = T.textOf(BRAND.blueBright);
  const drop = { onDragOver: (e) => { e.preventDefault(); setOver(true); }, onDragLeave: () => setOver(false), onDrop: (e) => { e.preventDefault(); setOver(false); if (!busy) pick(e.dataTransfer.files?.[0]); } };
  const brand = loadBrand();
  return (
    <>
      <input ref={input} type="file" accept=".xlsx,.xls,.xlsm,.xlsb,.ods,.csv,.tsv,.txt,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-label="Project list"
        style={{ display: "none" }} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      <button type="button" data-import-drop className="di-drop pmo-focusable" disabled={busy} onClick={() => input.current?.click()} {...drop}
        style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, padding: phone ? "26px 16px" : "34px 20px", borderRadius: R.lg, cursor: busy ? "progress" : "pointer", textAlign: "center",
          border: `2px dashed ${over ? BRAND.blueBright : T.borderStrong}`, background: over ? `${BRAND.blueBright}16` : T.card2, color: T.text, fontFamily: TYPE.body.fontFamily }}>
        <span className="di-lift" style={{ width: 56, height: 56, borderRadius: 99, display: "grid", placeItems: "center", background: `${BRAND.blueBright}1F`, border: `1px solid ${BRAND.blueBright}55` }}>
          {busy ? <RefreshCw className="di-spin" size={24} color={blue} /> : <Upload size={24} color={blue} />}
        </span>
        <span style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.35, overflowWrap: "anywhere" }}>{busy ? <>Reading {asTyped(file?.name) || "your list"}</> : phone ? "Choose your project list" : "Drop your project list here, or choose a file"}</span>
        <span style={{ fontSize: 12.5, color: T.muted, lineHeight: 1.5 }}>{busy ? "Finding the headings, amounts and dates" : "Excel or CSV, the way it is. You see the result before anything changes."}</span>
      </button>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: phone ? "1fr" : "repeat(3, minmax(0, 1fr))", gap: phone ? 10 : SP.md }}>
        {[[Columns3, "Your own headings", "“Scheme”, “Lead”, “Budget £k”: the portal works out what they mean."], [Coins, "Any amounts and dates", "Thousands or millions, other currencies, totals and title lines."], [Lock, "Stays with you", "The file is read in this browser and is never uploaded."]].map(([Icon, title, text]) => (
          <li key={title} style={{ display: "flex", gap: 10, minWidth: 0 }}>
            <Icon size={17} color={T.textOf(BRAND.gold)} style={{ flexShrink: 0, marginTop: 2 }} />
            <span style={{ minWidth: 0 }}><span style={{ display: "block", fontSize: 13, fontWeight: 700, color: T.text }}>{title}</span><span style={{ fontSize: 12.5, color: T.textSoft, lineHeight: 1.5 }}>{text}</span></span>
          </li>
        ))}
      </ul>
      <div style={{ ...card(T), padding: "12px 14px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <span style={{ flex: "1 1 200px", minWidth: 0, fontSize: 13, color: T.textSoft, lineHeight: 1.5 }}><b style={{ color: T.text }}>No list at hand?</b> Take a typical one: 12 projects, sub-totals, thousands of pounds.</span>
        <Button T={T} variant="gold" icon={Sparkles} disabled={busy} onClick={onSample}>Try a sample list</Button>
        <Button T={T} variant="ghost" icon={Download} disabled={busy} onClick={async () => giveFile(await templateList({ currency, site: brand.site, manager: brand.manager }), "Project list template.xlsx")}>Template</Button>
      </div>
    </>
  );
}

// ── step 2: what will happen ──
function Preview({ T, phone, currency, plan, file, keep, setKeep, correct, saving }) {
  const lines = importLines(plan, { currency: asTyped(currency), stageLabel, keep, manager: sampleManager()?.full_name }), { facts } = plan, gone = plan.gone.length;
  const h = hangingOn(plan.gone.map((p) => p.id)), lost = [[h.files, "file"], [h.updates, "update"], [h.todos, "to-do"]].filter(([n]) => n).map((x) => count(...x)), others = gone - plan.investments;
  const goes = plan.sampleGoes
    ? <>The sample’s {count(others, "project")}{plan.investments ? ` and ${count(plan.investments, "investment")}` : ""} go, with their files, updates and to-dos. “Reset demo” brings them back.</>
    : <>The {count(others, "project")} that {others === 1 ? "is" : "are"} not in it {others === 1 ? "goes" : "go"}{plan.investments ? `, the sample’s ${count(plan.investments, "investment")} too` : ""}{lost.length ? `, with ${lost.join(", ").replace(/, ([^,]*)$/, " and $1")}` : ""}.</>;
  const tiles = [["Added", plan.added, DATA.positive, Plus], ["Updated", plan.updated, BRAND.blueBright, RefreshCw], [keep ? "Kept" : "Removed", keep ? gone + plan.unchanged : gone, keep || plan.sampleGoes ? DATA.neutral : DATA.danger, keep ? Check : Trash2], ["To check", lines.check.length, DATA.warning, AlertTriangle]];
  if (saving) return (
    <div className="di-in" style={{ padding: phone ? "28px 4px" : "44px 40px", display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 14, fontWeight: 600, color: T.text }} aria-live="polite"><span>{saving.text ? saving.text + "…" : "Starting…"}</span><span style={{ fontVariantNumeric: "tabular-nums", color: T.muted }}>{saving.percent}%</span></div>
      <div role="progressbar" aria-label="Import" aria-valuemin={0} aria-valuemax={100} aria-valuenow={saving.percent} style={{ height: 10, borderRadius: 9, background: T.border, overflow: "hidden" }}>
        <div className="di-bar" style={{ width: `${saving.percent}%`, height: "100%", borderRadius: 9, background: `linear-gradient(90deg, ${BRAND.blue}, ${DATA.positive})` }} />
      </div>
    </div>
  );
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${phone ? 2 : 4}, minmax(0, 1fr))`, gap: SP.sm }}>
        {tiles.map(([label, value, color, Icon], i) => (
          <div key={i} data-import-tile={label.toLowerCase().replace(" ", "-")} className="di-in" style={{ ...card(T), padding: "11px 14px", borderTop: `2px solid ${value ? color : T.border}`, animationDelay: `${i * 45}ms` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600, color: T.textSoft }}><Icon size={13} color={value ? T.textOf(color) : T.muted} />{label}</div>
            <div style={{ ...TYPE.metric, fontSize: 26, marginTop: 4, color: value ? T.textOf(color) : T.muted }}>{num(value)}</div>
          </div>
        ))}
      </div>

      {gone > 0 && (
        <div role="radiogroup" aria-label="What happens to the projects that are not in your list" style={{ display: "grid", gridTemplateColumns: phone ? "1fr" : "1fr 1fr", gap: SP.sm }}>
          {[[false, "Only my list", goes], [true, "Add it to what is here", <>The other {count(gone, "project")} stay{gone === 1 ? "s" : ""} beside yours.</>]].map(([value, title, text]) => {
            const on = keep === value;
            return (
              <button key={title} type="button" role="radio" aria-checked={on} data-import-keep={String(value)} className="pmo-focusable" onClick={() => setKeep(value)}
                style={{ display: "flex", gap: 11, alignItems: "flex-start", textAlign: "left", padding: "12px 14px", borderRadius: R.md, cursor: "pointer", fontFamily: TYPE.body.fontFamily, color: T.text,
                  background: on ? `${BRAND.blueBright}17` : "transparent", border: `1px solid ${on ? BRAND.blueBright : T.border}`, boxShadow: on ? `inset 0 0 0 1px ${BRAND.blueBright}` : "none", transition: `background ${MOTION.fast}, border-color ${MOTION.fast}` }}>
                <span aria-hidden="true" style={{ width: 16, height: 16, borderRadius: 99, flexShrink: 0, marginTop: 2, border: `2px solid ${on ? BRAND.blueBright : T.borderStrong}`, display: "grid", placeItems: "center" }}>{on && <span style={{ width: 7, height: 7, borderRadius: 99, background: BRAND.blueBright }} />}</span>
                <span style={{ minWidth: 0 }}><b style={{ display: "block", fontSize: 13.5 }}>{title}</b><span style={{ fontSize: 12.5, color: T.textSoft, lineHeight: 1.5 }}>{text}</span></span>
              </button>
            );
          })}
        </div>
      )}

      {lines.check.length > 0 && (
        <Notice T={T} color={DATA.warning} icon={AlertTriangle} data-import-check="">
          <b style={{ fontSize: 13.5 }}>Please check</b>
          <LineList T={T} lines={lines.check} first={4} />
        </Notice>
      )}

      <Projects T={T} phone={phone} currency={currency} plan={plan} />

      <div style={{ display: "grid", gridTemplateColumns: phone ? "minmax(0, 1fr)" : "minmax(0, 1.12fr) minmax(0, 1fr)", gap: phone ? SP.lg : SP.xl, alignItems: "start" }}>
        <Columns T={T} facts={facts} />
        <div style={{ display: "flex", flexDirection: "column", gap: SP.lg, minWidth: 0 }}>
          <Words T={T} plan={plan} />
          {(facts.free.heads.length > 0 || facts.dates) && (
            <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {facts.free.heads.length > 0 && <Choice T={T} name="unit" label="Amounts are" value={facts.free.scale} onChange={(scale) => correct({ scale })} items={[[1, "whole"], [1e3, "thousands"], [1e6, "millions"]]} />}
              {facts.dates && <Choice T={T} name="dates" label={`“${facts.dates.example}” has the`} value={facts.dates.dayFirst} onChange={(dayFirst) => correct({ dayFirst })} items={[[true, "day first"], [false, "month first"]]} />}
            </section>
          )}
          {lines.read.length + lines.left.length > 0 && (
            <section>
              <Title T={T} icon={ListChecks}>How it was read</Title>
              <LineList T={T} lines={[...lines.read, ...lines.left]} first={5} dot />
            </section>
          )}
          <NewValues T={T} plan={plan} />
        </div>
      </div>
      {file.sample && <button type="button" className="pmo-focusable" onClick={() => giveFile(file.buffer, SAMPLE_NAME)} style={{ ...more(T), alignSelf: "flex-start" }}><Download size={14} />Download this sample list and open it in Excel</button>}
      {phone && <p style={{ margin: 0, fontSize: 12.5, color: T.muted, lineHeight: 1.5 }}>{NOTE}</p>}
    </>
  );
}

function LineList({ T, lines, first, dot }) {
  const [all, setAll] = useState(false), show = all || lines.length <= first + 1 ? lines : lines.slice(0, first);
  return (
    <>
      <ul style={{ listStyle: "none", margin: "6px 0 0", padding: 0, display: "flex", flexDirection: "column", gap: 6 }}>
        {show.map((line, i) => (
          <li key={i} style={{ display: "flex", gap: 8, fontSize: 12.5, lineHeight: 1.5, color: T.textSoft, overflowWrap: "anywhere" }}>
            {dot && <Check size={13} color={T.textOf(DATA.positive)} style={{ flexShrink: 0, marginTop: 3 }} />}<span style={{ minWidth: 0 }}>{line}</span>
          </li>
        ))}
      </ul>
      {show.length < lines.length && <button type="button" className="pmo-focusable" onClick={() => setAll(true)} style={more(T)}>{num(lines.length - show.length)} more<ChevronDown size={14} /></button>}
    </>
  );
}

function Choice({ T, name, label, value, onChange, items }) {
  return (
    <div role="radiogroup" aria-label={label} data-import-choice={name} style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <span style={{ fontSize: 13, fontWeight: 600, color: T.text }}>{label}</span>
      <span style={{ display: "inline-flex", padding: 3, gap: 2, borderRadius: R.md, background: T.card2, border: `1px solid ${T.border}` }}>
        {items.map(([v, text]) => (
          <button key={text} type="button" role="radio" aria-checked={v === value} className="pmo-focusable" onClick={() => v !== value && onChange(v)}
            style={{ minHeight: 34, padding: "0 12px", borderRadius: R.sm, border: "none", cursor: "pointer", font: `600 12.5px ${TYPE.body.fontFamily}`, color: v === value ? "#fff" : T.textSoft, background: v === value ? BRAND.blue : "transparent" }}>{text}</button>
        ))}
      </span>
    </div>
  );
}

// ── the projects as the portal will show them ──
const budgetOf = (v) => v.df_recommended_amount || v.bac || v.su_requested_amount || 0;
function Projects({ T, phone, currency, plan }) {
  const [all, setAll] = useState(plan.rows.length <= FIRST_ROWS + 3), rows = plan.rows.slice(0, all ? MOST_ROWS : FIRST_ROWS), rest = plan.rows.length - rows.length;
  const item = (row) => {
    const v = { ...(row.was || { workflow_stage: "identified", pct_complete: 0 }), ...row.values }, changes = Object.entries(row.changes).filter(([f]) => f !== "duration_months" && f !== "actual_start_date");
    return { row, v, tag: row.was ? (changes.length || row.managers.length ? "Updated" : "No change") : null, leads: row.leads.join(", "), changes,
      place: [v.code && v.code !== "-" ? asTyped(v.code) : null, v.campus ? asTyped(v.campus) : null].filter(Boolean).join(" · ") };
  };
  const chip = (tag) => tag && <span style={{ fontSize: 10.5, fontWeight: 700, padding: "1px 7px", borderRadius: 99, marginLeft: 7, whiteSpace: "nowrap", color: T.textOf(tag === "Updated" ? BRAND.blueBright : DATA.neutral), background: `${tag === "Updated" ? BRAND.blueBright : DATA.neutral}1F` }}>{tag}</span>;
  const changeLine = (changes) => changes.length > 0 && <span style={{ display: "block", fontSize: 12, color: T.textSoft, lineHeight: 1.5, marginTop: 2 }}>{changes.slice(0, 3).map(([f, [a, b]]) => `${FIELD_NAMES[f] || f}: ${plain(f, a)} → ${plain(f, b)}`).join(" · ")}{changes.length > 3 ? ` · ${changes.length - 3} more` : ""}</span>;
  const bar = (pct) => (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <span aria-hidden="true" style={{ width: 46, height: 5, borderRadius: 9, background: T.border, overflow: "hidden" }}><span style={{ display: "block", width: `${pct || 0}%`, height: "100%", borderRadius: 9, background: DATA.positive }} /></span>
      <span style={{ fontVariantNumeric: "tabular-nums", minWidth: 32, textAlign: "right" }}>{Math.round(pct || 0)}%</span>
    </span>
  );
  const th = { ...TYPE.label, fontSize: 10.5, letterSpacing: "0.06em", color: T.muted, textAlign: "left", padding: "9px 12px", borderBottom: `1px solid ${T.border}`, whiteSpace: "nowrap" }, td = { padding: "9px 12px", borderTop: `1px solid ${T.border}`, fontSize: 12.5, color: T.textSoft, verticalAlign: "top" };
  const list = rows.map(item);
  return (
    <section data-import-projects="">
      <Title T={T} icon={LayoutDashboard}>Your projects, as the portal will show them</Title>
      {phone ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
          {list.map(({ row, v, tag, place, changes }, i) => (
            <div key={i} className="di-in" style={{ ...card(T), padding: "10px 12px", animationDelay: `${Math.min(i, 6) * 40}ms` }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: T.text, overflowWrap: "anywhere" }}>{asTyped(v.name)}{chip(tag)}</div>
              <div style={{ fontSize: 12, color: T.muted, marginTop: 1, overflowWrap: "anywhere" }}>{place}</div>
              {changeLine(changes)}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 7, fontSize: 12.5, color: T.textSoft }}><StageDots T={T} stage={v.workflow_stage} /><b style={{ color: T.text, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{currency} {compact(budgetOf(v))}</b></div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ ...card(T), background: "transparent", marginTop: 8, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
            <colgroup><col /><col style={{ width: 138 }} /><col style={{ width: 172 }} /><col style={{ width: 104 }} /><col style={{ width: 116 }} /></colgroup>
            <thead><tr><th style={{ ...th, borderBottom: "none" }}>Project</th><th style={{ ...th, borderBottom: "none" }}>Manager</th><th style={{ ...th, borderBottom: "none" }}>Stage</th><th style={{ ...th, borderBottom: "none", textAlign: "right" }}>Budget</th><th style={{ ...th, borderBottom: "none", textAlign: "right" }}>Done</th></tr></thead>
            <tbody>
              {list.map(({ row, v, tag, leads, place, changes }, i) => (
                <tr key={i} className="di-in" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                  <td style={td}><span style={{ fontWeight: 700, color: T.text, overflowWrap: "anywhere" }}>{asTyped(v.name)}</span>{chip(tag)}<span style={{ display: "block", fontSize: 12, color: T.muted, overflowWrap: "anywhere" }}>{place}</span>{changeLine(changes)}</td>
                  <td style={{ ...td, overflowWrap: "anywhere" }}>{leads ? asTyped(leads) : <span style={{ color: T.muted }}>none given</span>}</td>
                  <td style={td}><StageDots T={T} stage={v.workflow_stage} /></td>
                  <td style={{ ...td, textAlign: "right", color: T.text, fontWeight: 600, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{currency} {compact(budgetOf(v))}</td>
                  <td style={{ ...td, textAlign: "right" }}>{bar(v.pct_complete)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rest > 0 && (all ? <p style={{ margin: "8px 0 0", fontSize: 12.5, color: T.muted }}>and {count(rest, "more project")}, read the same way.</p>
        : <button type="button" className="pmo-focusable" onClick={() => setAll(true)} style={more(T)}>{plan.rows.length > MOST_ROWS ? `Show ${MOST_ROWS} of ${num(plan.rows.length)}` : `Show all ${num(plan.rows.length)}`}<ChevronDown size={14} /></button>)}
    </section>
  );
}

// ── what the headings and words mean ──
function Columns({ T, facts }) {
  const [all, setAll] = useState(false), used = facts.columns.filter((c) => c.field), idle = [...facts.unusedColumns, ...facts.unusedAmounts], show = all || used.length <= 13 ? used : used.slice(0, 12);
  return (
    <section data-import-columns="" style={{ minWidth: 0 }}>
      <Title T={T} icon={Columns3}>What your headings mean</Title>
      <div style={{ ...card(T), marginTop: 8, padding: "4px 0" }}>
        {show.map((c, i) => (
          <div key={i} className="di-in" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 16px minmax(0, 1.1fr)", gap: 8, alignItems: "baseline", padding: "6px 12px", animationDelay: `${Math.min(i, 13) * 28}ms` }}>
            <span style={{ minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: T.text, overflowWrap: "anywhere" }}>{asTyped(c.head)}</span>
              {c.example && <span title={asTyped(c.example)} style={{ display: "block", fontSize: 11.5, color: T.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{asTyped(c.example)}</span>}
            </span>
            <ArrowRight size={13} color={T.muted} aria-label="is read as" style={{ alignSelf: "start", marginTop: 3 }} />
            <span style={{ minWidth: 0, fontSize: 12.5, fontWeight: 600, color: T.textOf(BRAND.blueBright) }}>{FIELD_NAMES[c.field]}
              {c.field === BUDGET && <span style={{ display: "block", fontSize: 11.5, fontWeight: 400, color: T.muted }}>{c.beside ? "requested and recommended" : "approved, once a project is"}</span>}
              {c.guessed && <span style={{ display: "block", fontSize: 11.5, fontWeight: 400, color: T.textOf(DATA.warning) }}>the closest match</span>}
            </span>
          </div>
        ))}
        {show.length < used.length && <button type="button" className="pmo-focusable" onClick={() => setAll(true)} style={{ ...more(T), margin: "0 2px" }}>{used.length - show.length} more headings<ChevronDown size={14} /></button>}
      </div>
      {idle.length > 0 && <p style={{ margin: "8px 0 0", display: "flex", gap: 7, fontSize: 12.5, color: T.muted, lineHeight: 1.5 }}><CircleSlash size={13} style={{ flexShrink: 0, marginTop: 3 }} /><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>Not used: {idle.slice(0, 8).map(asTyped).join(", ")}{idle.length > 8 ? ` and ${idle.length - 8} more` : ""}</span></p>}
    </section>
  );
}
function Words({ T, plan }) {
  const [all, setAll] = useState(false);
  const words = [...plan.stageWords.flatMap((w) => [...w.as].map(([stage, n]) => ({ said: w.said, n, to: stageLabel(stage), color: STAGE_META[stage]?.color }))), ...plan.stageWords.filter((w) => w.kept).map((w) => ({ said: w.said, n: w.kept, to: "stage stays", color: DATA.neutral })),
    ...plan.priorityWords.filter((w) => w.as).map((w) => ({ said: w.said, to: PRIORITY_NAMES[w.as], color: BRAND.gold }))];
  if (!words.length) return null;
  const show = all || words.length <= 9 ? words : words.slice(0, 8);
  return (
    <section data-import-words="">
      <Title T={T} icon={Sparkles}>What your words mean</Title>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
        {show.map((w, i) => (
          <span key={i} className="di-in" style={{ display: "inline-flex", alignItems: "center", gap: 6, maxWidth: "100%", padding: "5px 10px", borderRadius: 99, border: `1px solid ${T.border}`, background: T.card2, fontSize: 12.5, color: T.textSoft, animationDelay: `${i * 30}ms` }}>
            <span style={{ overflowWrap: "anywhere" }}>{asTyped(w.said)}</span><ArrowRight size={12} color={T.muted} style={{ flexShrink: 0 }} aria-label="is read as" />
            <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 99, background: w.color, flexShrink: 0 }} /><b style={{ color: T.text, whiteSpace: "nowrap" }}>{w.to}</b>{w.n > 1 && <span style={{ color: T.muted }}>{w.n}</span>}
          </span>
        ))}
        {show.length < words.length && <button type="button" className="pmo-focusable" onClick={() => setAll(true)} style={{ ...more(T), marginLeft: 0 }}>{words.length - show.length} more</button>}
      </div>
    </section>
  );
}
function NewValues({ T, plan }) {
  const v = plan.newValues, groups = [[MapPin, "campus", "campuses", v.campuses], [UserRound, "project manager", "project managers", plan.newManagers], [Building2, "cost centre", "cost centres", v.cost_centers], [Building2, "segment", "segments", v.sectors], [MapPin, "region", "regions", v.regions], [Building2, "organisation", "organisations", v.segments]].filter(([, , , list]) => list.length);
  if (!groups.length) return null;
  return (
    <section data-import-new="">
      <Title T={T} icon={Plus}>New in the portal</Title>
      <div style={{ display: "flex", flexDirection: "column", gap: 7, marginTop: 6 }}>
        {groups.map(([Icon, one, many, list]) => (
          <div key={one} style={{ display: "flex", gap: 8, fontSize: 12.5, lineHeight: 1.5, color: T.textSoft }}>
            <Icon size={13} color={T.muted} style={{ flexShrink: 0, marginTop: 3 }} />
            <span style={{ minWidth: 0, overflowWrap: "anywhere" }}><b style={{ color: T.text }}>{count(list.length, one, many)}</b>: {list.slice(0, 6).map(asTyped).join(", ")}{list.length > 6 ? ` and ${list.length - 6} more` : ""}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── step 3: done ──
function DoneStep({ T, phone, currency, plan, keep, result }) {
  const all = [...plan.rows.map((row) => ({ ...(row.was || {}), ...row.values, leads: row.leads })), ...(keep ? plan.gone.filter((p) => (p.portfolio || "capex") === "capex") : [])], places = new Set(all.map((p) => key(p.campus)).filter(Boolean)), people = new Set(plan.rows.flatMap((row) => row.leads.map(key)));
  const figures = [[num(all.length), all.length === 1 ? "project" : "projects"], [`${currency} ${compact(all.reduce((s, p) => s + (Number(p.df_recommended_amount) || 0), 0))}`, "total budget"], [num(places.size), places.size === 1 ? "campus" : "campuses"], [num(people.size), people.size === 1 ? "project manager" : "project managers"]].filter(([value]) => value !== "0");
  const did = [result.added && `${num(result.added)} added`, result.updated && `${num(result.updated)} updated`, result.removed && `${num(result.removed)} removed`].filter(Boolean).join(", ");
  return (
    <div data-import-done="" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: SP.lg, padding: phone ? "10px 0 4px" : "14px 8px 6px", textAlign: "center" }}>
      <span style={{ position: "relative", width: 68, height: 68, display: "grid", placeItems: "center" }}>
        <span className="di-ring" aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: 99, border: `2px solid ${DATA.positive}` }} />
        <span className="di-pop" style={{ width: 68, height: 68, borderRadius: 99, display: "grid", placeItems: "center", background: `${DATA.positive}22`, border: `1px solid ${DATA.positive}77` }}><CheckCircle2 size={34} color={T.textOf(DATA.positive)} /></span>
      </span>
      <p style={{ margin: 0, fontSize: 14, color: T.textSoft, lineHeight: 1.6, maxWidth: 470 }}>{did ? `${did[0].toUpperCase()}${did.slice(1)}. ` : ""}The dashboard, the timeline, the cash flow, the monthly report and the assistant now work on {keep ? "your projects and the sample together" : "your list"}.{!people.size ? ` ${sampleManager()?.full_name || "Someone"} from the sample stands in as project manager for every second project.` : ""}</p>
      <div style={{ width: "100%", display: "grid", gridTemplateColumns: `repeat(${phone && figures.length === 4 ? 2 : figures.length}, minmax(0, 1fr))`, gap: SP.sm }}>
        {figures.map(([value, label], i) => (
          <div key={i} className="di-in" style={{ ...card(T), padding: "12px 10px", animationDelay: `${120 + i * 60}ms` }}>
            <div style={{ ...TYPE.metricSm, fontSize: 20, color: T.text, whiteSpace: "nowrap" }}>{value}</div><div style={{ fontSize: 12, color: T.muted, marginTop: 3 }}>{label}</div>
          </div>
        ))}
      </div>
      <p style={{ margin: 0, fontSize: 12.5, color: T.muted, lineHeight: 1.55, maxWidth: 470 }}>Your list stays in this browser. “Reset demo” brings the sample back.</p>
    </div>
  );
}
