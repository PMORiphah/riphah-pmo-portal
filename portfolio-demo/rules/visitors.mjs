// Portfolio demo build rules: small things on single pages that nine people who tried the demo stumbled over. Loaded after the plain
// words and polish.mjs.
const WHO = "window.__DEMO__?.role";
export const VISITOR_RULES = [
  // who takes the last decision, in neutral words
  ["last approval: who decides", 'sub="With Managing Trustee"', 'sub="With senior management"'], ["last approval: who decides, dashboard", 'note:"Managing Trustee"', 'note:"Senior management"'],
  // ── signing out goes straight to the start screen: no other sign-in page in between ──
  ["sign out: straight to the start screen", "const handleLogout = async () => {\n    stopSimBridge();", "const handleLogout = async () => {\n    if (window.__DEMO__?.signOut) return window.__DEMO__.signOut();\n    stopSimBridge();"],

  // ── who is who ──
  ["role: account box", 'guest:"Guest" }[session?.role]', 'guest:"Senior management" }[session?.role]'],
  ["role: account box, a long role", 'display:"inline-flex", alignItems:"center", flexShrink:0,\n      fontSize:9.5, fontWeight:700, letterSpacing:"0.06em", textTransform:"uppercase",\n      color:T.sidebarName,', 'display:"inline-flex", alignItems:"center", flexShrink:0, whiteSpace:"nowrap",\n      fontSize:9.5, fontWeight:700, letterSpacing: String(roleText).length > 8 ? 0 : "0.06em", textTransform:"uppercase",\n      color:T.sidebarName,'],
  ["role: chips", /label:"Guest",(\s*)c:T\.textOf\(DATA\.neutral\)/g, 'label:"Senior management",$1c:T.textOf(DATA.neutral)'],
  ["role: badge", 'ink:T.textSoft, label:"Guest" }', 'ink:T.textSoft, label:"Senior management" }'],
  ["role: last writer", 'guest:"Guest" }[cm.lastRole]', 'guest:"Senior management" }[cm.lastRole]'],
  ["role: sign-in list", '["guest", "Guest"]]', '["guest", "Senior management"]]'],
  ["team: no fixed initials (rows)", /\["(deputy_pmo|exec_pmo|po1|po2)",(\s*)"[A-Z]{2}"\]/g, '["$1",$2"–"]'],
  ["team: no fixed initials (heads)", /initials="(?:YK|OJ)"/g, 'initials="–"'],
  ["words by role: projects", 'subtitle:"All capital projects across the portfolio"', `subtitle: ${WHO} === "project_manager" ? "Your projects, from approval to handover" : "All capital projects across the portfolio"`],
  ["words by role: updates list", '{ id:"all", label:"My Projects" }', `{ id:"all", label: ${WHO} === "project_manager" ? "My Projects" : "All Projects" }`],
  ["words by role: waiting (figure)", 'label="Waiting on managers"', `label={${WHO} === "project_manager" ? "Waiting for you" : "Waiting on managers"}`],
  ["words by role: waiting (card)", 'card("Waiting on managers",', `card(${WHO} === "project_manager" ? "Waiting for you" : "Waiting on managers",`],

  // ── a finger does not click ──
  ["hints: team", '"Hover a card and press its pencil to edit"', '"Press a card\'s pencil to edit"'],
  ["hints: projects legend", "Click one to show only those projects", "Choose one to show only those projects"],
  ["hints: slices", /· click a slice to (filter|show those lines)/g, "· choose a slice to $1"],
  ["hints: sites bars", "· click a bar to show that site", "· choose a bar to show that site"],
  ["hints: months", "· click a month to show it", "· choose a month to show it"],
  ["hints: suppliers", "· click to show a supplier", "· choose one to show its orders"],
  ["hints: people", "· click a person to jump to their tasks", "· choose a person to jump to their tasks"],
  ["hints: achievements list", "newest first · click one to read it", "newest first · choose one to read it"],
  ["hints: inventory", "· click a bar, slice or month to filter", "· choose a bar, slice or month to filter"],
  ["hints: cash flow", "· click a bar or slice to", "· choose a bar or slice to"],
  ["hints: payments", "Net paid by project · click to jump", "Net paid by project · choose one to go there"],

  // ── a project without a brief: no empty box for people who cannot write one ──
  ["brief: no empty box", "  if (!brief) return (\n    <div data-ai-brief-empty=", "  if (!brief && !canRefresh) return null;\n  if (!brief) return (\n    <div data-ai-brief-empty="],

  // ── project header: year and organisation stay together ──
  ["project header: one piece", /\{details\.fiscal_year && \(\s*<span style=\{\{ \.\.\.TYPE\.caption, color:T\.heroFgMuted \}\}>\{details\.fiscal_year\}<\/span>\s*\)\}\s*\{details\.segments\?\.name && \(\s*<span style=\{\{ \.\.\.TYPE\.caption, color:T\.heroFgMuted \}\}>· \{details\.segments\.name\}<\/span>\s*\)\}/, '{(details.fiscal_year || details.segments?.name) && <span style={{ ...TYPE.caption, color:T.heroFgMuted, whiteSpace:"nowrap" }}>{[details.fiscal_year, details.segments?.name].filter(Boolean).join(" · ")}</span>}'],

  // ── search hints that fit on a phone ──
  ["hint fits: inventory", 'placeholder="Search item, material, PO, supplier or project…"', 'placeholder="Search items, orders, suppliers…"'],
  ["hint fits: past projects", 'placeholder="Search name, ID, campus or manager…"', 'placeholder="Search name or manager…"'],
  ["hint fits: PMO Review", 'placeholder="Search PDD number, project, initiator…"', 'placeholder="Search PDDs…"'],

  ["one title for the finance director", /Director Finance/g, "Finance Director"],

  // ── where a project was opened from ──
  ["project: the page it was opened from", 'subtitle:`From ${returnPage === "perf" ? "Performance" : "Projects"}`', 'subtitle:`From ${returnPage === "cmd" ? portal.title : PAGE_TITLES[returnPage]?.title || "Projects"}`'],
  ["project: and the way back", 'returnLabel={returnPage === "perf" ? "Performance" : "Projects"}', 'returnLabel={returnPage === "cmd" ? portal.title : PAGE_TITLES[returnPage]?.title || "Projects"}'],

  // ── inventory: a sheet to try the import with ──
  ["inventory: a sample sheet", '"Comparing it with the portal" : "or drop it here"}</span>\n            </button>', '"Comparing it with the portal" : "or drop it here"}</span>\n            </button>\n            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 4, flexWrap: "wrap", fontSize: 13, color: T.textSoft }}>No SAP export at hand?<button type="button" className="pmo-focusable" data-sample-sheet="" disabled={step === "reading"} onClick={async () => { const f = await window.__DEMO_SAMPLES__.sapSheet().catch(() => null); if (f) pick(f); else setErr("There are no purchase orders of this year to make a sample from."); }} style={{ border: "none", background: "none", padding: "10px 6px", minHeight: 40, cursor: "pointer", color: T.textOf(BRAND.blueBright), fontWeight: 700, fontSize: 13, fontFamily: TYPE.body.fontFamily, textDecoration: "underline", textUnderlineOffset: 3 }}>Try it with a sample sheet</button></div>'],

  // ── purchases ──
  ["purchases: the number on the badge", "fontSize: 15 }}>PR {t.n}</span>", "fontSize: 18 }}>{t.n}</span>"],
  ["purchases: files come from the page itself", "async function openUrl(path, token) {", 'async function pageLink(path) {\n  const r = await fetch("https://api.demo.invalid/storage/v1/object/sign/project-attachments/" + String(path).split("/").map(encodeURIComponent).join("/"), { method: "POST", body: "{}" }).then((x) => (x.ok ? x.json() : null)).catch(() => null);\n  return r?.signedURL || null;\n}\nasync function openUrl(path, token) {'],
  ["purchases: open a file", 'const url = await fileLink("project-attachments", path, token);\n  if (!url) { if (w) w.close();', 'const url = (await fileLink("project-attachments", path, token)) || (await pageLink(path));\n  if (!url) { if (w) w.close();'],
  ["purchases: the e-mail picture", 'fileLink("project-attachments", doc.file_path, token).then((u) => on && setSrc(u));', 'fileLink("project-attachments", doc.file_path, token).then((u) => u || pageLink(doc.file_path)).then((u) => on && setSrc(u));'],

  // ── deliverables: a note is read whole; a press opens it for writing ──
  ["deliverables: notes wrap", '  useEffect(() => setV(value), [value]);\n  return (\n    <input value={v} onChange={e => setV(e.target.value)} placeholder="+ note"', '  useEffect(() => setV(value), [value]);\n  if (v && !focus) return (\n    <button type="button" className="pmo-focusable" onClick={() => setFocus(true)} title="Change the note"\n      style={{ display:"-webkit-box", WebkitLineClamp:3, WebkitBoxOrient:"vertical", overflow:"hidden", width:"100%", textAlign:"left", background:"none", border:0, borderRadius:R.sm, padding:"3px 0", cursor:"text",\n        fontSize:12, lineHeight:1.4, fontFamily:TYPE.body.fontFamily, color:T.textSoft, overflowWrap:"break-word", textWrap:"pretty" }}>{v}</button>);\n  return (\n    <input value={v} autoFocus={focus} onChange={e => setV(e.target.value)} placeholder="+ note"'],

  // ── monthly report: what the portal holds, sheets as high as their content on screen, a whole cover on paper ──
  ["report: spending is in the portal", "The portal does not yet hold spending or physical progress, so neither is reported.", "What has been paid and how far the work is stands in the portal, project by project."],
  ["report: sheets on screen, cover on paper", "  html.br-printing .br-page:last-child { break-after: auto; }", "  html.br-printing .br-page:last-child { break-after: auto; }\n  html.br-printing .br-page { zoom: .955; }\n  html.br-printing .br-cover { margin: 0 !important; padding: 26px 32px 22px !important; }\n  html.br-printing .br-cover-rule { margin: 0 0 22px !important; }"],
  ["report: no empty half sheets on screen", "  html:not(.br-printing) .br-a4-print { display: none; }", "  html:not(.br-printing) .br-a4-print { display: none; }\n  html:not(.br-printing) .br-page { min-height: 0 !important; }"],

  ["report: page numbers", "{period} · page {n} of {total}</span>", "{period} · page {n}</span>"],
  ["report: table heads stand apart", "textTransform:\"uppercase\", letterSpacing:.6, padding:\"6px 8px\", borderBottom:`2px solid ${C.line}` };", "textTransform:\"uppercase\", letterSpacing:0, padding:\"6px 5px\", borderBottom:`2px solid ${C.line}` };"],

  ["report: wider column", 'widths={["34%", "11%", "14%", "14%", "9%", "9%", "9%"]}', 'widths={["30%", "11%", "14%", "14%", "13%", "9%", "9%"]}'],
  ["report: moved to approved", "the portal stage date, which is not the MT sanction date", "counted by the day the stage changed in the portal"],

  // ── charts on a phone ──
  ["cash flow: whole figures on the axis", /left:\s?isCompact\s?\?\s?-10\s?:\s?0/g, "left:0"],
  ["inventory: the new year beside its line", 'label={{ value: "FY 26-27", position: "insideTopLeft"', 'label={{ value: "FY 26-27", position: compact ? "insideTopRight" : "insideTopLeft"'],
  ["More tab: what waits for a person", '(pastInMore ? pastCount : 0) + (AI_ON && session?.role === "pmo" ? aiCount : 0);', "(pastInMore ? pastCount : 0); void aiCount;"],
  ["More tab: the three dots stay in sight", "position: \"absolute\", top: -4, right: -7, minWidth: 15, height: 15, padding: \"0 3px\",\n              borderRadius: R.pill, background: BRAND.gold,", "position: \"absolute\", top: id === \"more\" ? -7 : -4, right: id === \"more\" ? -13 : -7, minWidth: 15, height: 15, padding: \"0 3px\",\n              borderRadius: R.pill, background: BRAND.gold,"],
];
