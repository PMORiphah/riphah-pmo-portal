import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Upload, FileSpreadsheet, CheckCircle2, AlertTriangle, Info, ChevronDown, ChevronRight, Check, Copy } from "lucide-react";
import { TYPE, SP, R, BRAND, DATA } from "./theme.js";
import { Button, Input, Modal, Select, Spinner } from "./ui.jsx";
import { HeroSwitch, toast } from "./ds.jsx";
import { SearchSelect } from "./formFields.jsx";
import { CLASS_LABEL, CLASS_SETTING } from "./inventoryClass.js";
import { readMe2j, planImport, stepsOf, knownFrom, suggestNetworks, sapIds, coverage, afterPlan, sums, newGroups, newCentres, inScope, normCode, SKIP, COMPARE } from "./inventoryImport.js";

/* ═══════════════════════════════════════════════════════════════════════════
   IMPORT SAP SHEET (PMO, 29 Oct 2026; SAP's own file since January 2027: "Build direct import")

   The window gives the project IDs to run ME2J with and takes SAP's list as it is. The file is read in the browser
   (nothing is sent until Import), compared with the portal and shown as a preview. Import adds new lines, updates
   changed ones (key PO number + item), marks lines SAP has deleted, and marks lines of the sheet's projects that the
   sheet no longer has as "Not in latest SAP sheet": they are kept, out of the totals (PMO decision), and come back if
   a later sheet has them. What the portal cannot know is asked first: whose network a new one is (a project with the
   same amount in SAP is proposed), the class of a new material group, name and site of a new profit centre. A file that
   lacks lines of its projects, looks older than the last one or shows no deleted lines needs a tick. One summary line goes
   to the Activity Log. Every step can be repeated, and importing the right file after a wrong one puts everything right.
   RLS: inventory_items is PMO only.
   ═══════════════════════════════════════════════════════════════════════════ */

const LIST = 40;            // lines listed per section before "and N more"
const EXISTING_COLS = "id,po_number,po_item,sap_deleted,not_in_sheet_since," + Object.keys(COMPARE).join(",");
const SITES = "inventory_profit_centres";
const LINKS = ["project_id", "past_project_id"];      // the portal's own numbers, shown in words
const WHY = {
  year: ["This year's projects with budget released", () => "of this year with budget released"],
  past: ["Past projects still open", (n) => `past project${n === 1 ? "" : "s"} still open`],
  arriving: ["Others with purchases still to come", (n) => `other${n === 1 ? "" : "s"} with purchases still to come`],
};
const fmt = (n) => Number(n || 0).toLocaleString("en", { maximumFractionDigits: 0 });
const fmtM = (n) => `${(Number(n || 0) / 1e6).toLocaleString("en", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}M`;
const fmtDay = (s) => new Date(s + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const some = (n, one) => `${fmt(n)} ${one}${n === 1 ? "" : "s"}`;
const fmtV = (f, v) => v === null || v === undefined || v === "" ? "—"
  : f === "is_service" ? (v ? "Service" : "Goods") : typeof v === "number" ? Number(v).toLocaleString("en", { maximumFractionDigits: 3 }) : String(v);

// What the browser says when the connection is gone differs from one to the next; what the server says is not for a reader.
const LOST = "The connection was lost.";
const plain = (e, otherwise) => /failed to fetch|networkerror|load failed|connection was lost/i.test(e?.message || "") ? LOST
  : e?.status === 401 ? "Your sign-in has run out." : e?.status >= 500 ? "The portal's database did not answer." : `${String(e?.message || otherwise).replace(/[.\s]+$/, "")}.`;

// SAP can also write a text list and name it .xls. Excel opens it, but it turns days and months round; only a real workbook is read.
const NO_BOOK = "This is not a real Excel workbook (it may be a text list that Excel can open). In SAP choose the Excel format (.xlsx) and export the list again.";
const isBook = (b) => [[0x50, 0x4b], [0xd0, 0xcf, 0x11, 0xe0]].some(x => x.every((c, i) => b[i] === c)) || /^(\xef\xbb\xbf)?<\?xml/.test(String.fromCharCode(...b.slice(0, 8)));

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* not allowed here: the old way */ }
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.cssText = "position:fixed;opacity:0";
  document.body.appendChild(ta); ta.select();
  try { return document.execCommand("copy"); } catch { return false; } finally { ta.remove(); }
}

const Notice = ({ T, tone = DATA.warning, icon: Icon = AlertTriangle, children, ...rest }) => (
  <div {...rest} style={{ display: "flex", gap: 8, padding: "10px 12px", borderRadius: R.md, background: `${tone}14`, border: `1px solid ${tone}55`, fontSize: 12.5, color: T.text, lineHeight: 1.55 }}>
    <Icon size={15} color={T.textOf(tone)} style={{ flexShrink: 0, marginTop: 2 }} /><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{children}</span>
  </div>
);
const Tile = ({ T, label, value, color, sub }) => (
  <div style={{ minWidth: 0, padding: "10px 12px", borderRadius: R.md, border: `1px solid ${T.border}`, background: T.card2 }}>
    <div style={{ ...TYPE.label, fontSize: 9.5, color: T.dim }}>{label}</div>
    <div style={{ ...TYPE.display, fontSize: 20, color: value ? T.textOf(color) : T.muted, fontVariantNumeric: "tabular-nums" }}>{fmt(value)}</div>
    {sub && <div style={{ ...TYPE.caption, color: T.muted }}>{sub}</div>}
  </div>
);
function Section({ T, title, color, items, render }) {
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  return (
    <div style={{ border: `1px solid ${T.border}`, borderRadius: R.md, overflow: "hidden" }}>
      <button className="pmo-focusable pmo-btn" aria-expanded={open} onClick={() => setOpen(!open)}
        style={{ display: "flex", alignItems: "center", gap: 6, width: "100%", padding: "8px 12px", background: T.card2, border: "none", cursor: "pointer",
          color: T.text, fontSize: 12.5, fontWeight: 700, textAlign: "left", fontFamily: TYPE.body.fontFamily }}>
        {open ? <ChevronDown size={14} color={T.muted} /> : <ChevronRight size={14} color={T.muted} />}
        <span style={{ width: 8, height: 8, borderRadius: 9, background: color, flexShrink: 0 }} />
        <span style={{ flex: 1 }}>{title}</span><span style={{ color: T.muted, fontWeight: 600 }}>{fmt(items.length)}</span>
      </button>
      {open && (
        <div className="pmo-scroll" style={{ maxHeight: 240, overflowY: "auto" }}>
          {items.slice(0, LIST).map((x, i) => (
            <div key={i} style={{ padding: "6px 12px", borderTop: `1px solid ${T.border}`, fontSize: 12, color: T.textSoft, overflowWrap: "anywhere" }}>{render(x)}</div>
          ))}
          {items.length > LIST && <div style={{ padding: "6px 12px", borderTop: `1px solid ${T.border}`, ...TYPE.caption, color: T.muted }}>and {fmt(items.length - LIST)} more</div>}
        </div>
      )}
    </div>
  );
}
const Link = ({ T, wide, children, ...rest }) => (   // wide: more room for a finger
  <button type="button" className="pmo-focusable" {...rest} style={{ border: 0, background: "none", padding: wide ? 8 : 0, margin: wide ? -8 : 0, flexShrink: 0, font: "inherit", fontWeight: 600, color: T.textOf(BRAND.blueBright), cursor: "pointer" }}>{children}</button>
);
/** One numbered step of the first screen; a line joins it to the next one. */
const Step = ({ T, n, done, last, title, right, children }) => (
  <div style={{ display: "flex", gap: SP.md }}>
    <div aria-hidden="true" style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <span style={{ width: 26, height: 26, flexShrink: 0, borderRadius: R.pill, display: "grid", placeItems: "center", fontSize: 12.5, fontWeight: 700,
        background: `${done ? DATA.positive : BRAND.blueBright}${T.badge}`, color: T.textOf(done ? DATA.positive : BRAND.blueBright) }}>{done ? <Check size={14} /> : n}</span>
      {!last && <span style={{ flex: 1, width: 1.5, marginTop: 4, background: T.border }} />}
    </div>
    <div style={{ flex: 1, minWidth: 0, paddingBottom: last ? 0 : SP.xl }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "6px 12px", minHeight: 26 }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: T.text }}>{title}</span>{right}
      </div>
      <div style={{ fontSize: 12.5, color: T.textSoft, lineHeight: 1.6, marginTop: 2 }}>{children}</div>
    </div>
  </div>
);
/** What the PMO is asked before the import: a title, one sentence, and a row per thing to answer (what it is | the answer). */
const Ask = ({ T, title, note, rows, isMobile, ...rest }) => (
  <div {...rest} style={{ border: `1px solid ${T.border}`, borderLeft: `3px solid ${BRAND.gold}`, borderRadius: R.md, overflow: "hidden", background: T.surface }}>
    <div style={{ padding: "10px 14px", background: T.card2 }}>
      <div style={{ fontSize: 13.5, fontWeight: 700, color: T.text }}>{title}</div>
      <div style={{ fontSize: 12, color: T.textSoft, lineHeight: 1.5, marginTop: 1 }}>{note}</div>
    </div>
    {rows.map(({ key, head, sub, texts, full, answer }) => (
      <div key={key} data-ask-row={key} style={{ display: "grid", gridTemplateColumns: isMobile ? "minmax(0,1fr)" : "minmax(0,1fr) 376px", gap: isMobile ? 8 : 16, alignItems: "center",
        padding: "9px 14px", borderTop: `1px solid ${T.border}` }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12.5, color: T.textSoft }}><b style={{ color: T.text }}>{head}</b>{sub ? ` · ${sub}` : ""}</div>
          {texts?.length > 0 && <div title={texts.join("\n")} style={{ ...TYPE.caption, color: T.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: isMobile || full ? "normal" : "nowrap" }}>{texts.join(" · ")}</div>}
        </div>
        <div style={{ minWidth: 0 }}>{answer}</div>
      </div>
    ))}
  </div>
);

export function InventoryImport({ T, session, supa, rows: shown, isMobile, onClose, onDone }) {
  const [step, setStep] = useState("pick");     // pick → reading → preview → saving → done
  const [err, setErr] = useState(null);
  const [facts, setFacts] = useState(null);     // the portal's projects, past projects, SAP projects, cost centres, and the two settings
  const [name, setName] = useState("");
  const [sheet, setSheet] = useState(null);     // the chosen file: { rows, existing, known, hint, asOf }
  const [choices, setChoices] = useState({});   // network → project ID or SKIP
  const [groups, setGroups] = useState({});     // material group → class
  const [centres, setCentres] = useState({});   // profit centre → { name, site }
  const [fix, setFix] = useState(null);         // networks whose project the PMO corrects; null = not asked for
  const [sure, setSure] = useState(false);
  const [partly, setPartly] = useState(false);  // a save broke off half-way: the answers stay as they were saved
  const [pct, setPct] = useState(0);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false), [listed, setListed] = useState(false), [over, setOver] = useState(false);
  const input = useRef(null), fixBox = useRef(null), box = useRef(null), there = useRef(true);      // there: this window is still open
  useEffect(() => { there.current = true; return () => { there.current = false; }; }, []);
  // A step that takes the pressed button away, or switches it off, leaves the keyboard nowhere, and Tab would go on behind the window.
  // Whoever types somewhere else meanwhile (the search, the assistant) keeps it.
  useEffect(() => {
    const win = box.current?.closest('[role="dialog"]'), at = document.activeElement;
    if (win && (!at || at === document.body || (win.contains(at) && at.matches(":disabled")))) win.focus({ preventScroll: true });
  }, [step]);
  const tok = session.access_token;
  // supa() hands out {} for an answer that broke off half-way: never take it for an empty list.
  const get = useCallback(async (path) => { const r = await supa(`/rest/v1/${path}`, {}, tok); if (!Array.isArray(r)) throw new Error(LOST); return r; }, [supa, tok]);

  const loadFacts = useCallback(async () => {
    const [projects, past, sap, costCentres, classes, sites] = await Promise.all([
      get("projects?select=id,code,name,amount_released,campus"), get("past_projects?select=id,code,name,status"),
      get("sap_projects?select=sap_id,description,commitment,expenditure,removed"), get("cost_centers?select=name"),
      ...[CLASS_SETTING, SITES].map(k => get(`settings?key=eq.${k}&select=value`))]);
    const f = { projects, past, sap, costCentres, rules: classes[0]?.value, map: sites[0]?.value }; setFacts(f); return f;
  }, [get]);
  useEffect(() => { if (!facts) loadFacts().catch(() => setErr("The portal's projects could not be loaded. Check the connection, then close this window and open it again.")); }, [loadFacts]); // eslint-disable-line react-hooks/exhaustive-deps
  const ids = useMemo(() => facts && sapIds({ ...facts, rows: shown || [] }), [facts, shown]);

  const newest = async () => (await get("inventory_items?select=updated_at&order=updated_at.desc&limit=1"))[0]?.updated_at;      // stamped on every change
  const pick = async (f) => {
    if (!f || step === "reading") return;      // one file at a time
    setErr(null); setName(f.name); setStep("reading");
    try {
      // Read again for every file: a project may have been added since, or a colleague's import has taught the portal something. First
      // the time of the last change: whatever is imported after it is noticed before anything is saved.
      const asOf = await newest(), fact = await loadFacts();
      const XLSX = await import("xlsx"), bytes = new Uint8Array(await f.arrayBuffer());
      if (!isBook(bytes)) throw new Error(NO_BOOK);
      let wb; try { wb = XLSX.read(bytes, { type: "array" }); } catch (e) {
        throw new Error(/password/i.test(e?.message || "") ? "This file is protected with a password. Save it without one and choose it again." : "This file could not be opened. Export the list from SAP again as an Excel file (.xlsx).");
      }
      const existing = [];                    // what the portal holds now
      for (let off = 0; ; off += 1000) {
        const part = await get(`inventory_items?select=${EXISTING_COLS}&order=id&limit=1000&offset=${off}`);
        existing.push(...part);
        if (part.length < 1000) break;
      }
      const known = { ...knownFrom(existing, fact.sap, [...fact.projects, ...fact.past]), day0: wb.Workbook?.WBProps?.date1904 ? 1462 : 0 };
      const sheets = wb.SheetNames.map(s => { const r = XLSX.utils.sheet_to_json(wb.Sheets[s], { header: 1, raw: true, defval: null, blankrows: false }); return { s, r, rd: readMe2j(r, f.name, known) }; });
      const lists = sheets.filter(x => !x.rd.error);       // usually the only sheet
      if (lists.length > 1) throw new Error(`This file holds ${lists.length} ME2J lists (the sheets ${lists.map(x => `“${x.s}”`).join(", ")}). Keep one list per file and import them one after the other.`);
      if (!lists.length) throw new Error((sheets.find(x => x.rd.headed) || sheets[0])?.rd.error || "The file is empty.");
      const [{ r: rows, rd: first }] = lists;
      setSheet({ rows, existing, known, asOf, hint: suggestNetworks(first.networks, fact.sap, known.projectOf) });
      setChoices({}); setGroups({}); setCentres({}); setFix(null); setSure(false); setPartly(false); setStep("preview");
    } catch (e) { setErr(plain(e, "The file could not be read.")); setStep("pick"); }
  };

  /* eslint-disable react-hooks/exhaustive-deps -- facts are there before a sheet is, and do not change after that */
  const picked = useMemo(() => ({ ...sheet?.hint, ...Object.fromEntries(Object.entries(choices).filter(([, c]) => c)) }), [sheet, choices]);
  const read = useMemo(() => sheet && readMe2j(sheet.rows, name, { ...sheet.known, choices: picked }), [sheet, picked]);
  const plan = useMemo(() => read && planImport(read, sheet.existing, facts.projects, facts.past), [read]);
  const after = useMemo(() => plan && { now: sums(afterPlan(sheet.existing)), then: sums(afterPlan(sheet.existing, plan)) }, [plan]);
  const askGroups = useMemo(() => plan ? newGroups(plan.add, facts.rules) : [], [plan]);
  const askCentres = useMemo(() => read ? newCentres(read.lines, facts.map, facts.costCentres, facts.projects) : [], [read]);
  const cover = useMemo(() => read && ids ? coverage(ids, read, facts.sap) : null, [read, ids]);
  const sapCost = useMemo(() => new Map((facts?.sap || []).map(p => [normCode(p.sap_id), Number(p.commitment || 0) + Number(p.expenditure || 0)])), [facts]);
  const names = useMemo(() => new Map([...(facts ? facts.sap.filter(p => !p.removed) : []).map(p => [normCode(p.sap_id), p.description]),
    ...(facts ? [...facts.past, ...facts.projects] : []).map(p => [normCode(p.code), p.name])].filter(([c]) => inScope(c)).map(([c, n]) => [c, n || c])), [facts]);
  /* eslint-enable react-hooks/exhaustive-deps */

  // The projects a network can belong to: first those that SAP has purchases for and nobody has here yet.
  const projectsFor = (net) => {
    const has = new Set([...sheet.known.projectOf.values(), ...Object.entries(picked).filter(([n]) => n !== net).map(([, c]) => c)]);
    const group = (c) => has.has(c) ? 2 : sapCost.get(c) > 0 ? 0 : 1, title = ["Purchases in SAP, not in the portal yet", "No purchases in SAP yet", "Has its network already"];
    return [...names].map(([c, n]) => ({ value: c, code: c, label: n, hint: sapCost.get(c) > 0 ? `PKR ${fmt(sapCost.get(c))} in SAP` : "", g: group(c), group: title[group(c)] })).sort((a, b) => a.g - b.g || a.label.localeCompare(b.label));
  };
  const open = read ? read.networks.filter(n => !picked[n.net]) : [];
  const unlinked = plan ? new Set(plan.add.filter(r => !r.project_id && !r.past_project_id).map(r => r.sap_project_code)).size : 0;
  const old = !!plan?.older && !plan.older.few, tick = !!plan && (plan.lost.length > 0 || old || plan.undeleted > 0 || read.noFlag);
  const centreNow = (c) => ({ name: c.name, site: c.site, ...centres[c.pc] });
  const learnt = {                              // what goes into the two settings
    groups: Object.fromEntries(askGroups.filter(g => groups[g.group]).map(g => [g.group, groups[g.group]])),
    centres: Object.fromEntries(askCentres.map(c => [c.pc, centreNow(c)]).filter(([, c]) => c.site).map(([pc, c]) => [pc, { name: c.name.trim() || null, site: c.site }])),
  };
  const updated = plan ? [...plan.update, ...plan.moved] : [];
  const changes = plan ? plan.add.length + updated.length + plan.markDeleted.length + plan.markMissing.length : 0;
  const nothing = !changes && !Object.keys(learnt.groups).length && !Object.keys(learnt.centres).length;
  const wait = open.length ? `Choose the project of ${open.length === 1 ? `network ${open[0].net}` : `${open.length} networks`} first.`
    : askGroups.some(g => !groups[g.group]) ? `Choose where the new material group${askGroups.length === 1 ? " counts" : "s count"}.`
      : askCentres.some(c => centres[c.pc]?.name?.trim() && !centreNow(c).site) ? "Choose the campus or site of the profit centre you named, or clear its name."
      : tick && !sure ? (old || plan.lost.length || read.noFlag ? `Choose the ${old ? "latest" : "complete"} file, or tick the box.` : "Tick the box to go on.") : "";

  // The card for a correction opens at the end of the window: bring it into view, with the keyboard in its field.
  const fixing = !!fix;
  useEffect(() => { if (!fixing) return; fixBox.current?.scrollIntoView({ block: "nearest" }); fixBox.current?.querySelector('[role="combobox"]')?.focus({ preventScroll: true }); }, [fixing]);

  const save = async () => {
    setStep("saving"); setPct(2); setErr(null);
    let sent = false;      // something has gone out: without an answer nobody knows whether it was saved
    const stay = (e) => { e.preventDefault(); e.returnValue = ""; }; window.addEventListener("beforeunload", stay);
    const write = (path, method, body, prefer = "return=minimal") => (sent = true) && supa(`/rest/v1/${path}`, { method, body: JSON.stringify(body), headers: { Prefer: prefer } }, tok);
    // What the page shows now is no longer right. When this window has been left, it is another page, opened in the meantime.
    const tell = (note) => { if (there.current) { onDone?.(); return; } window.dispatchEvent(new Event("pmo-inventory")); toast({ duration: 20000, ...note }); };
    // Corrected networks first: as soon as anything is saved, they are. Then what the portal has learnt, then the lines.
    const steps = stepsOf(plan).map(s => () => write(`inventory_items?${s.query}`, s.method, s.body, s.prefer)), jobs = steps.splice(0, plan.corrected.length);
    // New material groups and profit centres go into the newest version of their setting; what it already has stays.
    const teach = (setting, part, news) => Object.keys(news).length && jobs.push(async () => {
      const value = (await get(`settings?key=eq.${setting}&select=value`))[0]?.value || {};
      const done = await write(`settings?key=eq.${setting}`, "PATCH", { value: { ...value, [part]: { ...news, ...value[part] } } }, "return=representation");
      if (!done?.length) throw new Error("The new material groups and profit centres could not be saved.");
    });
    teach(CLASS_SETTING, "groups", learnt.groups); teach(SITES, "profit_centres", learnt.centres);
    jobs.push(...steps);
    let done = 0;
    try {
      if (!partly && await newest() !== sheet.asOf) throw new Error("Somebody imported a file after you chose yours. Choose your file again");
      for (const j of jobs) { await j(); done++; setPct(Math.round(2 + 93 * done / jobs.length)); }
      const res = { added: plan.add.length, updated: updated.length, deleted: plan.markDeleted.length, missing: plan.markMissing.length };
      const told = { networks: [...read.networks.map(n => n.net), ...(fix || [])].filter(n => picked[n]).map(n => `${n}: ${picked[n] === SKIP ? "left out" : picked[n]}`),
        material_groups: Object.entries(learnt.groups).map(([g, c]) => `${g}: ${CLASS_LABEL[c] || c}`), profit_centres: Object.entries(learnt.centres).map(([pc, c]) => `${pc}: ${[c.name, c.site].filter(Boolean).join(", ")}`) };
      const entry = {
        actor_id: session.user_id, actor_name: session.full_name || session.username, actor_role: session.role,
        action: "import", entity_type: "inventory_items", entity_id: null,
        summary: `Inventory import from ${name} (${read.fiscalYears.join(", ")}): ${res.added} new, ${res.updated} updated, ${res.deleted} deleted in SAP, ${res.missing} not in the sheet`,
        details: { ...res, unchanged: plan.unchanged, left_out: plan.leftOut, fiscal_years: read.fiscalYears, filename: name,
          ...Object.fromEntries(Object.entries(told).filter(([, l]) => l.length).map(([k, l]) => [k, l.join("; ")])) },
      };
      // One line for one import: before a second try it looks whether only the answer was lost the first time.
      const line = async (again) => {
        try {
          if (!again || !(await get(`activity_log?select=id&summary=eq.${encodeURIComponent(entry.summary)}&created_at=gt.${encodeURIComponent(sheet.asOf || "2026-01-01")}&limit=1`)).length) await write("activity_log", "POST", entry);
          return true;
        } catch { return false; }
      };
      const logged = await line();
      setPct(100); setResult({ ...res, logged, line }); setStep("done");
      tell({ tone: "success", title: "The import is finished", message: `${fmt(res.added)} new, ${fmt(res.updated)} updated, ${fmt(res.deleted)} deleted in SAP.${logged ? "" : " Only its line for the Activity Log could not be saved."}` });
    } catch (e) {
      const maybe = partly || (sent && !(e?.status < 500)), half = done > 0 || maybe; setPartly(half);
      setErr(`${plain(e, "The import stopped.")} ${done ? `${done} of ${jobs.length} steps are saved. Press Import again to finish the rest.`
        : maybe ? "A part may be saved already. Press Import again to finish it." : "Nothing was saved."}`);
      setStep("preview");
      tell({ tone: "danger", title: half ? "The import is not finished" : "The import was not saved", message: "Open Inventory and import the same file once more." });
    } finally { window.removeEventListener("beforeunload", stay); }
  };

  const lineLabel = (r) => <><b style={{ color: T.text }}>{r.description}</b> <span style={{ color: T.muted }}>· PO {r.po_number}/{r.po_item} · {r.sap_project_code}{r.total != null ? ` · ${r.currency || "PKR"} ${fmt(r.total)}` : ""}</span></>;

  const answer = (net, c) => setChoices(s => ({ ...s, [net]: c }));
  const choose = (net, c) => (
    <SearchSelect T={T} value={c} items={projectsFor(net)} onChange={v => answer(net, v)} placeholder={c === SKIP ? "Left out of this import" : "Choose the project…"} searchPlaceholder="Project name or ID…"
      aria-label={`Project of network ${net}`} title={names.get(c)} wrap edge={c ? null : BRAND.gold} style={{ padding: "7px 10px" }} />);
  // A project has one network in SAP. Whoever has it already, in the portal or in this table, is named.
  const holder = (net, c) => [...Object.entries(picked), ...sheet.known.projectOf].find(([n, p]) => n !== net && p === c && !(n in picked && picked[n] !== c))?.[0];
  const remark = (net, c, total) => {
    if (!c || c === SKIP) return null;
    const other = holder(net, c), cost = sapCost.get(c) || 0;
    if (other) return ["warn", `Network ${other} has this project already`];
    if (c === sheet.hint[net]) return ["ok", "✓ Same amount in SAP"];
    return [cost < total / 2 ? "warn" : "", cost > 0 ? `SAP shows PKR ${fmt(cost)} for this project` : "SAP shows no purchases for this project"];
  };
  const tint = (k) => T.textOf(k === "warn" ? DATA.warning : DATA.positive);
  // Those without a proposal first: they need an answer.
  const networkRows = [...(read?.networks || [])].sort((a, b) => !!sheet.hint[a.net] - !!sheet.hint[b.net]).map(n => {
    const c = picked[n.net], say = remark(n.net, c, n.total);
    return { key: n.net, head: `Network ${n.net}`, sub: `${some(n.lines, "line")} · PKR ${fmt(n.total)}${n.foreign ? " and another currency" : ""}`, texts: n.texts, full: !sheet.hint[n.net], answer: (
      <>
        {choose(n.net, c)}
        <div style={{ ...TYPE.caption, display: "flex", justifyContent: "space-between", gap: 8, marginTop: 3, color: T.muted }}>
          <span data-remark={say?.[0]} style={say?.[0] ? { color: tint(say[0]) } : undefined}>{say?.[1]}</span>
          {c === SKIP ? <Link T={T} wide onClick={() => answer(n.net, undefined)}>Take them in</Link> : <Link T={T} wide onClick={() => answer(n.net, SKIP)} aria-label={`Leave out the lines of network ${n.net}`}>Leave out</Link>}
        </div>
      </>) };
  });
  // A network that an earlier import gave to the wrong project: the PMO picks it and gives it another one.
  const fixRows = () => {
    const own = sheet.known.projectOf, lines = new Map(); read.lines.forEach(l => { if (read.remembered.has(l.sap_network)) lines.set(l.sap_network, (lines.get(l.sap_network) || 0) + 1); });
    const nets = [...lines].map(([n, k]) => ({ value: n, code: n, label: names.get(own.get(n)) || own.get(n), hint: `${own.get(n)} · ${some(k, "line")}` })).sort((a, b) => a.label.localeCompare(b.label));
    return [...fix.map(n => ({ key: n, head: `Network ${n}`, sub: some(lines.get(n) || 0, "line"), texts: [`So far: ${names.get(own.get(n)) || own.get(n)} (${own.get(n)})`], full: true, answer: (
      <>{choose(n, picked[n] || own.get(n))}
        {picked[n] && picked[n] !== own.get(n) && holder(n, picked[n]) && <div style={{ ...TYPE.caption, marginTop: 3, color: tint("warn") }}>Network {holder(n, picked[n])} has this project already</div>}</>) })),
      { key: "more", head: fix.length ? "One more network" : "Network to correct", answer: (
        <SearchSelect T={T} value="" items={nets.filter(n => !fix.includes(n.value))} onChange={n => setFix(l => [...l, n])} placeholder="Choose the network…" searchPlaceholder="Network, project name or ID…" aria-label="Network to correct" style={{ padding: "7px 10px" }} />) }];
  };
  const groupRows = askGroups.map(g => ({ key: g.group, head: g.group, sub: some(g.lines, "line"), texts: g.texts, answer: (
    <HeroSwitch T={T} onDark={false} size="sm" value={groups[g.group]} onChange={v => setGroups(s => ({ ...s, [g.group]: v }))}
      items={[["equipment", isMobile ? "Equipment" : "Equipment & assets"], ["building", isMobile ? "Building" : "Building works"], ["consumable", "Consumables"]]} />) }));
  const centreRows = askCentres.map(c => {
    const v = centreNow(c), put = (x) => setCentres(s => ({ ...s, [c.pc]: { ...v, ...x } }));
    return { key: c.pc, head: c.pc, sub: some(c.lines, "line"), answer: (
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 148px", gap: 8 }}>
        <Input T={T} full value={v.name} onChange={e => put({ name: e.target.value })} placeholder="Name" aria-label={`Name of profit centre ${c.pc}`} />
        <Select T={T} full style={{ color: T.text }} value={v.site} onChange={e => put({ site: e.target.value })} aria-label={`Campus or site of profit centre ${c.pc}`}>
          <option value="">Not assigned yet</option>
          {(facts.map?.sites || []).map(s => <option key={s} value={s}>{s}</option>)}
        </Select>
      </div>) };
  });
  const notes = plan ? [
    [plan.leftOut, "deleted in SAP and never loaded", "is left out", "are left out"],
    [read.skipped.leftOut, "", "is left out as you chose", "are left out as you chose"],
    [read.skipped.noProject, "without a network or project", "is left out", "are left out"],
    [read.skipped.older, "of projects before FY 25-26", "is left out", "are left out"],
    [read.skipped.duplicate, "given twice", "is imported once", "are imported once"],
    [plan.stillMissing, "", "stays marked “Not in latest SAP sheet”", "stay marked “Not in latest SAP sheet”"],
  ].filter(([n]) => n).map(([n, what, one, many]) => [some(n, "line"), what, n === 1 ? one : many].filter(Boolean).join(" "))
    .concat(unlinked ? `${some(unlinked, "project")} with new lines ${unlinked === 1 ? "is" : "are"} not in the portal and ${unlinked === 1 ? "keeps its" : "keep their"} SAP name` : [], "Projects that are not in this file stay as they are") : [];

  const busy = step === "reading";
  const say = { marginRight: "auto", flex: "1 1 260px", alignSelf: "center", fontSize: 12, lineHeight: 1.5, fontWeight: 600 };
  const footer = step === "preview" ? (
    <>
      {wait ? <span data-import-wait style={{ ...say, color: T.textOf(DATA.warning) }}>{wait}</span> : err && <span role="alert" style={{ ...say, color: T.textOf(DATA.danger) }}>{err}</span>}
      <Button T={T} variant="ghost" onClick={() => { setStep("pick"); setSheet(null); setErr(null); }}>Choose another file</Button>
      <Button T={T} variant="primary" icon={Upload} disabled={nothing || !!wait} onClick={save}>{nothing && !wait ? "Nothing to import" : "Import"}</Button>
    </>
  ) : step === "saving" ? (
    <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 12, minHeight: 34 }}>
      <div role="progressbar" aria-label="Import progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={{ flex: 1, height: 8, borderRadius: 9, background: T.border, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: BRAND.blueBright, transition: "width .3s ease" }} />
      </div>
      <span style={{ fontSize: 12, color: T.textSoft, fontVariantNumeric: "tabular-nums" }}>Saving… {pct}%</span>
    </div>
  ) : step === "done" ? <Button T={T} variant="primary" onClick={onClose}>Done</Button> : <Button T={T} variant="ghost" onClick={onClose}>Cancel</Button>;

  return (
    <Modal T={T} title="Import SAP sheet" sub="SAP's purchase orders by project (ME2J)" icon={FileSpreadsheet}
      onClose={step === "saving" ? () => {} : onClose} closeOnOutside={step === "done"} escape={step === "pick" || step === "done"} isMobile={isMobile} width={760} footer={footer}>
      <div ref={box} data-inv-import style={{ display: "flex", flexDirection: "column", gap: SP.md, fontFamily: TYPE.body.fontFamily }}>
        {err && step === "pick" && <Notice T={T} tone={DATA.danger} role="alert">{err}</Notice>}

        {(step === "pick" || busy) && (
          <div>
            <Step T={T} n={1} done={copied} title="Copy the project IDs" right={
              <Button T={T} size="sm" variant="accent" tone={BRAND.blueBright} icon={copied ? Check : Copy} disabled={!ids}
                onClick={async () => { if (await copyText(ids.map(x => x.code).join("\r\n"))) setCopied(true); else setListed(true); }}>
                {copied ? "Copied" : ids ? `Copy ${ids.length} IDs` : "Loading…"}</Button>}>
              {ids && <>
                {Object.keys(WHY).map(k => [ids.filter(x => x.why === k).length, WHY[k][1]]).filter(([n]) => n).map(([n, t]) => `${n} ${t(n)}`).join(", ")}.{" "}
                <Link T={T} aria-expanded={listed} onClick={() => setListed(!listed)}>{listed ? "Hide the list" : "See the list"}</Link>
              </>}
              {listed && ids && (   // marking the list by hand takes the IDs only, not the names
                <div data-sap-ids className="pmo-scroll" style={{ maxHeight: 220, overflowY: "auto", marginTop: 8, paddingBottom: 6, border: `1px solid ${T.border}`, borderRadius: R.md, background: T.card2 }}>
                  {Object.keys(WHY).map(k => [k, ids.filter(x => x.why === k)]).filter(([, l]) => l.length).map(([k, l]) => (
                    <div key={k}>
                      <div style={{ ...TYPE.label, color: T.muted, padding: "9px 12px 3px", userSelect: "none" }}>{WHY[k][0]} · {l.length}</div>
                      {l.map(x => (
                        <div key={x.code} style={{ display: "flex", gap: 10, padding: "2px 12px", fontSize: 12 }}>
                          <span style={{ ...TYPE.mono, fontSize: 11.5, color: T.text, flexShrink: 0 }}>{x.code}</span>
                          <span style={{ color: T.muted, userSelect: "none", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.name}</span>
                        </div>))}
                    </div>))}
                </div>)}
            </Step>
            <Step T={T} n={2} title="Run ME2J in SAP with them">
              Beside “Project” open Multiple selection, press “Upload from clipboard”, then Copy. Leave the document type empty and export the list as an Excel file (.xlsx). Nothing needs to be changed in the file.
            </Step>
            <Step T={T} n={3} last title="Bring SAP's file here">
              <input ref={input} type="file" accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                style={{ display: "none" }} onChange={e => { pick(e.target.files?.[0]); e.target.value = ""; }} aria-label="SAP sheet" />
              <button className="pmo-focusable pmo-btn" disabled={busy} onClick={() => input.current?.click()}
                onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files?.[0]); }}
                style={{ opacity: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, width: "100%", marginTop: 6, padding: "24px 16px", borderRadius: R.lg, cursor: busy ? "wait" : "pointer",
                  border: `1.5px dashed ${over ? BRAND.blueBright : T.borderStrong}`, background: over ? `${BRAND.blueBright}14` : T.card2, color: T.text, fontFamily: TYPE.body.fontFamily }}>
                {busy ? <Spinner size={22} color={T.textOf(BRAND.blueBright)} /> : <Upload size={22} color={T.textOf(BRAND.blueBright)} />}
                <span style={{ fontSize: 13.5, fontWeight: 700, overflowWrap: "anywhere" }}>{busy ? `Reading ${name || "the file"}…` : "Choose the file, or drop it here"}</span>
                <span style={{ ...TYPE.caption, color: T.muted }}>{busy ? "Comparing it with the portal" : "You see first what would change. Nothing is saved until you press Import."}</span>
              </button>
            </Step>
          </div>
        )}

        {(step === "preview" || step === "saving") && plan && (
          <>
            <div style={{ fontSize: 13, color: T.textSoft, overflowWrap: "anywhere" }}>
              <b style={{ color: T.text }}>{name}</b>{[read.fiscalYears.join(", "), read.codes.size ? some(read.codes.size, "project") : "", some(read.lines.length + read.skipped.waiting + read.skipped.leftOut, "active line")].filter(Boolean).map(x => ` · ${x}`).join("")}
              {read.deleted.size ? ` · ${fmt(read.deleted.size)} deleted in SAP` : ""}{read.newest ? ` · newest order ${fmtDay(read.newest)}` : ""}
            </div>
            <fieldset disabled={step === "saving" || partly} style={{ display: "contents" }}>
              {networkRows.length > 0 && <Ask T={T} isMobile={isMobile} data-ask="networks" rows={networkRows} title={networkRows.length === 1 ? "Which project is this network?" : "Which projects are these networks?"}
                note={`SAP's file names the network, not the project. ${networkRows.length === 1 ? "This one is" : "These are"} new; the portal remembers ${networkRows.length === 1 ? "it" : "them"} once you import.${
                  Object.keys(sheet.hint).length ? " Where SAP shows the same amount, the project is filled in already; please check it." : ""}`} />}
              {groupRows.length > 0 && <Ask T={T} isMobile={isMobile} data-ask="groups" rows={groupRows} title={groupRows.length === 1 ? "A new material group" : "New material groups"}
                note="Where should these items count? The portal remembers it for the next files." />}
              {centreRows.length > 0 && <Ask T={T} isMobile={isMobile} data-ask="centres" rows={centreRows} title={centreRows.length === 1 ? "A new profit centre" : "New profit centres"}
                note="Check the name and the campus or site that the Inventory page will show." />}
              {plan.older && <Notice T={T} {...(old ? {} : { tone: DATA.info, icon: Info })} data-older>
                {plan.older.last ? `This file looks older than what the portal holds: its newest order is from ${fmtDay(plan.older.newest)}, the portal has orders up to ${fmtDay(plan.older.last)}.${plan.older.back
                  ? ` Importing it would undo a delivery, an invoice or a deletion in ${some(plan.older.back, "line")}.` : ""} Choose the latest file instead.`
                  : `In ${some(plan.older.back, "line")}${plan.older.codes.length ? ` of ${plan.older.codes.slice(0, 3).map(c => `${names.get(c) || c} (${c})`).join(", ")}${plan.older.codes.length > 3 ? ` and ${plan.older.codes.length - 3} more` : ""}` : ""
                  } a delivery, an invoice or a deletion is taken back. ${old ? "If that happened in SAP, tick the box. If not," : "If that did not happen in SAP,"} this ${plan.older.codes.length ? "part of the file" : "file"} is older than what the portal holds: choose the latest one.`}</Notice>}
              {plan.lost.length > 0 && <Notice T={T} data-lost>
                {plan.lost.map(s => `${fmt(s.missing)} of the ${fmt(s.of)} ${s.fy} lines`).join(" and ")} that the portal holds for these projects {plan.markMissing.length === 1 ? "is" : "are"} not in this file.
                If the list was cut short or filtered, choose the complete one instead.</Notice>}
              {plan.undeleted > 0 && !read.noFlag && !plan.older && <Notice T={T} data-revived>
                {some(plan.undeleted, "line")} that SAP had deleted {plan.undeleted === 1 ? "is" : "are"} active again in this file. If SAP has taken the deletion back, tick the box.</Notice>}
              {read.noFlag && <Notice T={T} data-undeleted>
                No line of this file is marked as deleted{plan.undeleted ? `, and ${some(plan.undeleted, "line")} that SAP had deleted would come back` : ". SAP has two columns for it, and this list holds only one of them"}. Add the item's “Deletion indicator” to the ME2J layout and export the list again.</Notice>}
              {tick && (
                <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12.5, color: T.text, cursor: "pointer" }}>
                  <input type="checkbox" checked={sure} onChange={e => setSure(e.target.checked)} style={{ marginTop: 2 }} />
                  I have checked it: this is the latest and complete list from SAP.
                </label>
              )}
            </fieldset>
            {read.lacks.length > 0 && <Notice T={T} data-lacks>
              SAP's list has no column {read.lacks.map(x => `“${x}”`).join(", ")}. New lines are saved without {read.lacks.length === 1 ? "it" : "them"}. Add {read.lacks.length === 1 ? "it" : "them"} to the ME2J layout for a complete import.</Notice>}
            {!open.length && cover && cover.here * 2 < cover.of && <Notice T={T} tone={DATA.info} icon={Info} data-few>
              This file holds only {cover.here} of the {cover.of} projects on the list. That is fine for an export of single projects. If you ran ME2J with the whole list, SAP took only the first IDs.</Notice>}
            {!open.length && cover?.lacking.length > 0 && cover.here * 2 >= cover.of && <Notice T={T} tone={DATA.info} icon={Info} data-lacking>
              SAP shows costs for {some(cover.lacking.length, "project")} on the list that {cover.lacking.length === 1 ? "is" : "are"} not in this file: {cover.lacking.slice(0, 6).map(x => `${x.name} (${x.code})`).join(", ")}
              {cover.lacking.length > 6 ? ` and ${cover.lacking.length - 6} more` : ""}. If {cover.lacking.length === 1 ? "it has" : "they have"} purchase orders, run ME2J for {cover.lacking.length === 1 ? "it" : "them"} once more and import that file too.
              {read.skipped.leftOut ? " It may be the network you left out above." : read.remembered.size && !fix ? " It may also be that a network of this file stands under the wrong project: see “A network has the wrong project?” below." : ""}</Notice>}
            {plan.otherType.length > 0 && <Notice T={T} tone={DATA.info} icon={Info} data-types>
              The file holds only the document type {[...read.types].sort().join(", ")}. {some(plan.otherType.length, "line")} of other types ({[...new Set(plan.otherType.map(r => r.po_type))].sort().join(", ")}) {plan.otherType.length === 1 ? "stays as it is" : "stay as they are"}.
              To update them too, leave the document type empty in ME2J.</Notice>}
            {changes > 0 && <div style={{ display: "grid", gridTemplateColumns: `repeat(${isMobile ? 2 : 4}, minmax(0,1fr))`, gap: SP.sm }}>
              <Tile T={T} label="New" value={plan.add.length} color={DATA.positive} sub="will be added" />
              <Tile T={T} label="Updated" value={updated.length} color={BRAND.blueBright} sub="will be changed" />
              <Tile T={T} label="Deleted in SAP" value={plan.markDeleted.length} color={DATA.danger} sub="will be marked" />
              <Tile T={T} label="Not in this sheet" value={plan.markMissing.length} color={DATA.warning} sub="kept, out of the totals" />
            </div>}
            <div data-import-after style={{ fontSize: 12.5, color: T.textSoft, lineHeight: 1.6 }}>
              {changes ? <>
                After the import the inventory holds <b style={{ color: T.text }}>{fmt(after.then.lines)} lines</b> (now {fmt(after.now.lines)}) for <b style={{ color: T.text }}>PKR {fmtM(after.then.total)}</b> (now {fmtM(after.now.total)}),
                of which <b style={{ color: T.text }}>{fmtM(after.then.open)}</b> is still to arrive (now {fmtM(after.now.open)}). {some(plan.unchanged, "line")} of the file {plan.unchanged === 1 ? "is" : "are"} unchanged.</>
                : open.length || read.skipped.leftOut ? "" : "The portal already holds everything in this file."}
              {read.skipped.waiting > 0 && ` Not counting ${some(read.skipped.waiting, "line")} that still ${read.skipped.waiting === 1 ? "needs its" : "need their"} project.`}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: SP.sm }}>
              <Section T={T} title="New lines" color={DATA.positive} items={plan.add} render={lineLabel} />
              <Section T={T} title="Updated lines" color={BRAND.blueBright} items={updated} render={u => (
                <>{lineLabel(u.row)}<div style={{ color: T.muted, marginTop: 2 }}>
                  {u.back && <span style={{ color: T.textOf(DATA.positive), fontWeight: 700 }}>{u.back === "deleted" ? "Back from deleted in SAP. " : "Back in the SAP sheet. "}</span>}
                  {u.changes.filter(c => !LINKS.includes(c.field)).map(c => `${COMPARE[c.field]}: ${fmtV(c.field, c.from)} → ${fmtV(c.field, c.to)}`).join(" · ")
                    || (u.changes.length ? "Now linked to the portal's project" : "")}
                </div></>
              )} />
              <Section T={T} title="Deleted in SAP (marked, out of the totals)" color={DATA.danger} items={plan.markDeleted} render={lineLabel} />
              <Section T={T} title="Not in this sheet (kept, marked “Not in latest SAP sheet”, out of the totals)" color={DATA.warning} items={plan.markMissing} render={lineLabel} />
            </div>
            {fix && <div ref={fixBox}><fieldset disabled={step === "saving" || partly} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}><Ask T={T} isMobile={isMobile} data-ask="fix" rows={fixRows()} title="Correct the project of a network"
              note="All its lines move to the project you choose, and the portal remembers it." /></fieldset></div>}
            <div style={{ ...TYPE.caption, color: T.muted, lineHeight: 1.6 }}>{notes.join(" · ")}.{" "}
              {!fix && !partly && step === "preview" && read.remembered.size > 0 && <Link T={T} onClick={() => setFix([])}>A network has the wrong project?</Link>}</div>
          </>
        )}

        {step === "done" && result && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: "18px 8px", textAlign: "center" }}>
            <CheckCircle2 size={30} color={T.textOf(DATA.positive)} />
            <div style={{ fontSize: 15, fontWeight: 700, color: T.text }}>Inventory updated</div>
            <div style={{ fontSize: 13, color: T.textSoft, lineHeight: 1.6 }}>
              {fmt(result.added)} new · {fmt(result.updated)} updated · {fmt(result.deleted)} marked deleted in SAP · {fmt(result.missing)} marked not in the sheet.
              <br />It now holds {fmt(after.then.lines)} lines for PKR {fmtM(after.then.total)}, of which {fmtM(after.then.open)} is still to arrive.
              <br />{result.logged ? "The Activity Log has a line for this import." : <>{result.again ? "The line for the Activity Log could still not be saved." : "Only the line for the Activity Log could not be saved."}{" "}
                <Link T={T} onClick={async () => {
                  if (result.trying) return;
                  setResult(r => ({ ...r, trying: true })); const logged = await result.line(true); setResult(r => ({ ...r, logged, trying: false, again: true })); if (logged) onDone?.();
                }}>{result.trying ? "Saving…" : "Try again"}</Link></>}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
