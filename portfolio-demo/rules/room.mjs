// Portfolio demo build rules: room on ordinary laptops (src/demoRoom.js). [name, pattern, replacement], see brand.mjs.
export const ROOM_RULES = [
  ["room: module", 'import { orbClearance } from "./AssistantAvatar.jsx";', 'import { orbClearance } from "./AssistantAvatar.jsx";\nimport { moreBelow } from "../portfolio-demo/src/demoRoom.js";'],
  ["room: strips with many tabs", 'data-tour="tab-strip" style={{', 'data-tour="tab-strip" data-many={tabs.length > 8 ? "" : undefined} style={{'],
  ["room: buttons of the header", '<Button key={a.label} T={T} variant="ghost" size="md" icon={a.icon} onClick={a.onClick}>\n          {a.label}\n        </Button>',
    '<span key={a.label} data-quick="" style={{ display:"inline-flex", flexShrink:0 }}><Button T={T} variant="ghost" size="md" icon={a.icon} onClick={a.onClick}>\n          {a.label}\n        </Button></span>'],
  ["room: more entries below", '<nav className="pmo-scroll" style={{ flex:1, padding:"6px 0", position:"relative", overflowY:"auto", overflowX:"hidden", zIndex:1 }}>', '<nav ref={moreBelow} className="pmo-scroll" style={{ flex:1, padding:"6px 0", position:"relative", overflowY:"auto", overflowX:"hidden", zIndex:1 }}>'],

  // ── things that come into view ──
  // A block much taller than the window (a list of all projects) stayed an empty box, because 6 % of it was never on the screen.
  ["room: tall blocks come in at once", '{ rootMargin: "0px 0px -8% 0px", threshold: 0.06 }', '{ rootMargin: "0px 0px -24px 0px", threshold: 0 }'],

  // ── header ──
  ["room: subtitle of the cash flows", /subtitle:"FY 26-27 monthly spend profile[^"\n]*"/, 'subtitle:"Monthly plan and releases, FY 2026-27"'],
  ["room: subtitle of a page", '<span style={{ ...TYPE.caption, color:T.muted }}>{subtitle}</span>', '<span data-subtitle="" style={{ ...TYPE.caption, color:T.muted }}>{subtitle}</span>'],

  // ── dashboard ──
  // The head: one row on a wide screen; below 1360 px two even rows (verdict and total, then the two indices).
  ["room: dashboard head in two even rows", ': { display:"flex", alignItems:"center", flexWrap:"wrap", gap:SP.xxl }),', ': vp.width < 1360 ? { display:"grid", gridTemplateColumns:"minmax(0,1.3fr) minmax(0,1fr)", alignItems:"center", gap:`${SP.lg}px ${SP.xxl}px` } : { display:"flex", alignItems:"center", flexWrap:"wrap", gap: vp.width < 1480 ? SP.lg : SP.xxl }),'],
  ["room: dashboard head, the indices below", 'style={cpt ? { minWidth:0 } : undefined}>\n          <div style={{ position:"relative", minWidth: cpt ? 0 : 96, cursor:"help" }}>', 'style={cpt ? { minWidth:0 } : vp.width < 1360 ? { order:1, justifySelf: label === "SPI" ? "end" : "start" } : undefined}>\n          <div style={{ position:"relative", minWidth: cpt ? 0 : 96, cursor:"help" }}>'],
  ["room: briefing headline in full", '...(open ? {} : { whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }) }}>{content.headline}</h2>', 'textWrap:"pretty" }}>{content.headline}</h2>'],

  // ── lists: every column has the width of what stands in it; below that the least important one goes ──
  ["room: projects, closer columns", 'const DROP_ORDER = ["strategic", "cc", "fiscal_year", "segment", "org"];', 'const tight = vpP.width < 1330;\n  if (tight) { const m = { name: vpP.width < 1100 ? 204 : 226, df:124, bac:96, priority:112, stage:188 }; COLS.forEach(c => { if (m[c.key]) c.min = m[c.key]; }); }\n  const DROP_ORDER = ["strategic", "cc", "fiscal_year", "segment", "org", "priority"];'],
  ["room: projects, what is there", 'const avail = vpP.width - sidebar - 24;', 'const avail = vpP.width - sidebar - 18;'],
  ["room: projects, number and actions", 'const fixed = 44 + (isPMO ? 84 : 0);', 'const fixed = (tight ? 40 : 58) + (isPMO ? (tight ? 106 : 116) : 0);'],
  ["room: projects, number", '<col style={{ width:58 }} />', '<col style={{ width: tight ? 40 : 58 }} />'],
  ["room: projects, actions", '{isPMO && <col style={{ width:116 }} />}', '{isPMO && <col style={{ width: tight ? 106 : 116 }} />}'],
  ["room: projects, words of the filters", 'label:"Segment",     sort:"segment",     min:104', 'label:"Segment",     sort:"segment",     min:156'],
  ["room: projects, cost centre", 'label:"Cost Centre", sort:"cc",          min:112', 'label:"Cost Centre", sort:"cc",          min:138'],
  ["room: projects, strategic priority", 'sort:"strategic", min:150', 'sort:"strategic", min:212'],
  ["room: projects, name of a cost centre", 'case "cc": return <span style={{ color:T.muted }}>{p.cost_centers?.name || "—"}</span>;', 'case "cc": return <span title={p.cost_centers?.name || ""} style={{ color:T.muted, whiteSpace:"normal", lineHeight:1.35, display:"block" }}>{String(p.cost_centers?.name || "—").replace(/\\s*\\(Code:[^)]*\\)/, "")}</span>;'],
  ["room: sites, name of a cost centre", 'overflow:"hidden", overflowWrap:"anywhere"}}>{p.costCentre || "—"}</span>', 'overflow:"hidden"}}>{String(p.costCentre || "—").replace(/\\s*\\(Code:[^)]*\\)/, "")}</span>'],
  ["room: sites, words of the filter", '<option value="">All cost centres</option>', '<option value="">All centres</option>'],
  ["room: sites, table", '<table className="ds-table" style={{width:"100%",borderCollapse:"separate",borderSpacing:0,tableLayout:"fixed"}}>', '<table data-fit="sites" className="ds-table" style={{width:"100%",borderCollapse:"separate",borderSpacing:0,tableLayout:"fixed"}}>'],
  ["room: sites, search beside the choice", 'style={{flex: vpC.isCompact ? "1 1 160px" : "0 1 340px", minWidth: vpC.isCompact ? 0 : 180}} />', 'style={{flex: vpC.isCompact ? "1 1 160px" : "1 1 180px", maxWidth: vpC.isCompact ? undefined : 340, minWidth: vpC.isCompact ? 0 : 160}} />'],
  ["room: sites, five figures", '<KpiGrid min={vpC.isCompact ? 130 : 150} gap={vpC.isCompact ? SP.sm : SP.md} style={{ marginTop:SP.md }}>\n              {tiles', '<KpiGrid data-five="" min={vpC.isCompact ? 130 : 150} gap={vpC.isCompact ? SP.sm : SP.md} style={{ marginTop:SP.md }}>\n              {tiles'],
  ["room: risks, table", '<table className="ds-table" style={{ width: "100%", tableLayout: "fixed" }}>\n              <colgroup>\n                <col style={{ width: 104 }}', '<table data-fit="risks" className="ds-table" style={{ width: "100%", tableLayout: "fixed" }}>\n              <colgroup>\n                <col style={{ width: 104 }}'],
  ["room: risks, owner in full", '<span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{risk.owner}</span>', '<span style={{ minWidth: 0, lineHeight: 1.3 }}>{risk.owner}</span>'],
  ["room: risks, project in full", 'fontWeight: 400, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={risk.project_name}>', 'fontWeight: 400, marginTop: 2 }} title={risk.project_name}>'],
  ["room: performance, table", '<table data-tour="perf-table" className="ds-table"', '<table data-tour="perf-table" data-fit="perf" className="ds-table"'],

  // ── cash flows: the five figures at the top ──
  ["room: cash flows, figure tiles", '<div data-tour={hook}\n      ref={(n) => { cl.ref.current', '<div data-tour={hook} data-cf-tile=""\n      ref={(n) => { cl.ref.current'],

  // ── timeline: all months in the window on every computer ──
  ["room: timeline, months", 'const COLW = Math.max(isCompact ? 44 : 58,', 'const COLW = Math.max(isCompact ? 44 : 30,'],
  ["room: timeline, names", 'const NAMEW0 = isCompact ? 132 : 250;', 'const NAMEW0 = isCompact ? 150 : window.innerWidth >= 1366 ? 296 : 226;'],

  // ── plan of a project ──
  ["room: plan, table", '<table data-tour="wbs-table" style={{ borderCollapse:"collapse", width:"100%", minWidth: isCompact ? 520 : 860 }}>', '<table data-tour="wbs-table" data-fit="wbs" style={{ borderCollapse:"collapse", width:"100%", minWidth: isCompact ? 520 : 0 }}>'],
  ["room: plan, names on two lines", 'fontWeight: kids ? 700 : 400, overflow:"hidden",\n                          textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{r.name}</span>', 'fontWeight: kids ? 700 : 400, lineHeight:1.35 }}>{r.name}</span>'],
  ["room: plan, least width of a name", '<th style={{ ...th, minWidth:230 }}>Task</th>', '<th style={{ ...th, minWidth:170, width:"34%" }}>Task</th>'],

  // ── team, updates, achievements, workspace, inventory ──
  ["room: team, chart in its box", 'minWidth: vpT.width < 900 ? 680 : 760,', 'minWidth: 0,'],
  ["room: updates, last writer", 'pmo:"PMO", project_manager:"Manager", guest:"Senior management" }[cm.lastRole] || "Someone"} wrote last · ` : ""}', 'pmo:"PMO", project_manager:"Manager", guest:"Senior management" }[cm.lastRole] || "Someone"}, ` : ""}'],
  ["room: achievements, short labels", /compact \? "(Total|This FY|Month)" :/g, '(compact || window.innerWidth < 1420) ? "$1" :'],
  ["room: achievements, the value", 'fontSize: compact ? 38 : 56, lineHeight: 1.02', 'fontSize: compact ? 38 : Math.min(56, Math.round(window.innerWidth / 27)), lineHeight: 1.02'],
  ["room: achievements, the latest in full", 'fontSize: 13.5, fontWeight: 600, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{latest.title}', 'fontSize: 13.5, fontWeight: 600, marginTop: 2, lineHeight: 1.35 }}>{latest.title}'],
  ["room: workspace, names of the team", '<div style={{ ...TYPE.bodySm, fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.m.kind === "member" ? plainName', '<div style={{ ...TYPE.bodySm, fontWeight: 800, lineHeight: 1.25, minHeight: vp.width < 1240 && !compact ? "2.5em" : undefined, display: vp.width < 1240 && !compact ? "grid" : "block", alignItems: "center" }}>{x.m.kind === "member" ? plainName'],
  ["room: inventory, its bar goes with the page", 'position: compact ? "relative" : "sticky", top: 8, zIndex: 6', 'position: compact || window.innerWidth < 1240 ? "relative" : "sticky", top: 8, zIndex: 6'],

  // ── one size and one letter for the figures in cards; pages as wide as their neighbours ──
  ["room: figures of the cards", 'fontFamily:FONT.body, fontSize: compact ? 20 : 24, fontWeight:700', 'fontFamily: window.__PMO_THEME__ ? FONT.body : FONT.display, fontSize: compact ? 20 : 24, fontWeight:700'],
  ["room: figures of the benefits", 'fontSize: compact ? 22 : 34, color: "#fff"', 'fontSize: compact ? 22 : 28, color: "#fff"'],
  ["room: figures of the workspace", 'fontSize: compact ? 24 : 34, color: "#fff"', 'fontSize: compact ? 24 : 28, color: "#fff"'],
  ["room: updates, as wide as the other pages", 'width:"100%", maxWidth:880, display:"flex"', 'width:"100%", maxWidth:1240, display:"flex"'],
  ["room: updates, filters only where the whole list stands", /\{displayProjects\.length > 0 && \((\s*<div role="group" aria-label="Filter threads" style=\{\{ display:"flex", gap:)5/, '{view !== "inbox" && displayProjects.length > 0 && ($14'],
  ["room: updates, another tab starts without a filter", 'data-tour={`updates-tab-${tab.id}`} onClick={() => setView(tab.id)}', 'data-tour={`updates-tab-${tab.id}`} onClick={() => { setView(tab.id); setListF("all"); }}'],
  ["room: updates, four filters in a row", 'alignItems:"center", gap:5, padding:"3px 9px", borderRadius:R.pill, fontSize:11, fontWeight:on ? 700 : 600,', 'alignItems:"center", gap:4, padding:"3px 7px", borderRadius:R.pill, fontSize:11, fontWeight:on ? 700 : 600,'],
  ["room: users, one row for a single administrator", "].filter(g => g.list.length);", `].filter(g => g.list.length).reduce((all, g) => { const was = all[all.length - 1];
    if (g.key === "pm" && was?.key === "pmo" && was.list.length === 1) all[all.length - 1] = { ...g, title:"PMO and project managers", list:[...was.list, ...g.list] }; else all.push(g); return all; }, []);`],
  ["room: inventory, its filters closed at first", 'localStorage.getItem("pmo-inventory-refine") !== "off"; } catch { return true; }', 'localStorage.getItem("pmo-inventory-refine") === "on"; } catch { return false; }'],
  ["room: inventory, filters kept open", 'if (v) localStorage.removeItem("pmo-inventory-refine"); else localStorage.setItem("pmo-inventory-refine", "off");', 'if (v) localStorage.setItem("pmo-inventory-refine", "on"); else localStorage.removeItem("pmo-inventory-refine");'],
  ["room: cashflows, a short label", /label="of which (?:PMDC|Accreditation)"/, 'label="Accreditation"'],

  // ── Monthly Report: the page says what stands in the latest one ──
  ["room: monthly report, as wide as the other pages", 'padding: isCompact ? SP.lg : `${SP.xl}px ${SP.xxl}px`, maxWidth:1100,', 'padding: isCompact ? SP.lg : `${SP.xl}px ${SP.xxl}px`, maxWidth:1400,'],
  ["room: monthly report, a sentence", /: `\$\{tagOf\(latest\)\[0\] === "Draft" \? "Draft" : "Latest"\}: \$\{latest\.title\.replace\((\/\^.+?\/), ""\)\}`;/, `: ((m) => tagOf(latest)[0] === "Draft" ? \`\${m}'s report is a draft: check it, then share it\` : latest.kind === "reconstructed" || (isPMO && !latestRc.length) ? \`\${m}'s report is published\`
      : isPMO ? \`\${m}'s report is out, opened by \${latestRc.filter(x => x.seen_at).length} of \${latestRc.length}\` : \`\${m}'s report is ready to read\`)(latest.title.replace($1, "").split(" ")[0]);`],
  ["room: monthly report, its figures are read", "select=id,title,period,kind,status,as_at,note,published_at,created_at&order=", "select=id,title,period,kind,status,as_at,note,published_at,created_at,headline:figures->headline&order="],
  ["room: monthly report, its figures", '{latest.note && <div style={{ ...TYPE.bodySm, color:T.textSoft, marginTop:8, display:"-webkit-box"', `{latest.headline && <div data-report-figures="" style={{ display:"flex", flexWrap:"wrap", gap: isCompact ? "10px 18px" : "12px 34px", marginTop:14 }}>
                    {[["Recommended", <>PKR {fmtM(latest.headline.df_total)}</>, \`\${latest.headline.capex_count} projects\`], ["Approved", <>PKR {fmtM(latest.headline.approved_bac)}</>, \`\${latest.headline.approved_count} projects\`],
                      ["Released", <>PKR {fmtM(latest.headline.released_total)}</>, \`\${fmtPct(latest.headline.released_pct_of_df, 0)} of recommended\`]].map(([k, v, s]) => <div key={k}>
                      <div style={{ ...TYPE.caption, color:T.muted }}>{k}</div><div style={{ fontFamily:TYPE.display.fontFamily, fontSize: isCompact ? 16 : 21, fontWeight:700, color:T.text, marginTop:2 }}>{v}</div><div style={{ ...TYPE.caption, color:T.muted }}>{s}</div></div>)}
                  </div>}
                  {latest.note && <div style={{ ...TYPE.bodySm, color:T.textSoft, marginTop:8, display:"-webkit-box"`],
  ["room: monthly report, a button to open it", /\{!isCompact && <span style=\{\{ display:"inline-flex", alignItems:"center", gap:6, \.\.\.TYPE\.caption, fontWeight:700, color:[^}]+\}\}><Eye size=\{15\} \/> Open<\/span>\}/, '{!isCompact && <span style={{ display:"inline-flex", alignItems:"center", gap:7, flexShrink:0, fontSize:13, fontWeight:700, padding:"10px 16px", borderRadius:R.md, border:`1px solid ${BRAND.gold}88`, background:`${BRAND.gold}14`, color:goldText(T) }}><Eye size={15} /> Open the report</span>}'],

  // ── what a client met on a laptop ──
  ["room: dashboard, its scroll bar", '<div style={{ flex:1, overflowY:"auto", overflowX:"hidden", padding:"20px 24px", display:"flex", flexDirection:"column", gap:20,', '<div className="pmo-scroll" style={{ flex:1, overflowY:"auto", overflowX:"hidden", padding:"20px 24px", display:"flex", flexDirection:"column", gap:20,'],
  ["room: conversation, its scroll bar", "<div ref={threadRef} data-thread-stream style", '<div ref={threadRef} data-thread-stream className="pmo-scroll" style'],
  ["room: side menu in the visitor's own colour", /sidebar:(\s*)("linear-gradient\(180deg, #14395C[^"]*")/, 'sidebar:$1BRAND.navy !== "#123C5C" ? `linear-gradient(180deg, ${BRAND.navy}, ${BRAND.navyDeep})` : $2'],
  ["room: a project without an ID", /\{(p|selProject\?)\.code \|\| "[-—]"\}/g, '{((id) => (id && id !== "-" ? id : "No project ID"))($1.code)}'],
  ["room: a project without an ID, asked for an update", 'sub={`${project.code || "-"} · ${project.name}`}', 'sub={[project.code !== "-" && project.code, project.name].filter(Boolean).join(" · ")}'],
  ["room: no progress reported yet", /title="(?:EVM|Earned value) starts when budget is released"\s*message="[^"]*"/, `title={Number(evm?.amount_released) > 0 ? "Earned value starts with the first reported progress" : "Earned value starts when the budget is released"}
                message={Number(evm?.amount_released) > 0 ? "Once a % complete is entered, the cost and schedule performance show here." : "Until then there is nothing to measure."}`],

  // ── small words ──
  ["room: documents, one of a kind", "${sh.items.length} ${sh.short}", '${sh.items.length} ${sh.items.length === 1 ? sh.short.replace(/s\\b/g, "") : sh.short}'],
  ["room: purchases, the amount once", /sums\.withCs \? `PKR \$\{fmtFull\(sums\.total\)\} · \$\{sums\.withCs\} [^`]*`/, 'sums.withCs ? `from ${sums.withCs} comparative statement${sums.withCs === 1 ? "" : "s"}`'],
  ["room: badge of a purchase to be made", /\(Tasks\/Goals\)/g, "(PMO Workspace)"],
  ["room: benefits for students", /Projects that improve (?:campus|site) life, learning spaces and the day-to-day of students/, "Projects that improve the learning spaces and the daily life of students"],
  ["room: timeline tab, the proposal is there", "key, label:meta.label, color:meta.color, done,", 'key, label: key === "pdd_not_submitted" && done ? "Proposal prepared" : meta.label, color:meta.color, done,'],

  // ── names and figures in full: two lines instead of dots ──
  ["room: dashboard head, its line", '{!vp.isCompact && <div style={{ width:1, alignSelf:"stretch", background:HT.heroDivider }} />}', '{vp.width >= 1360 && <div style={{ width:1, alignSelf:"stretch", background:HT.heroDivider }} />}'],
  ["room: performance filters in rows", '...(vpD.isCompact ? { overflowX:"auto", scrollbarWidth:"none",\n          WebkitMaskImage:"linear-gradient(90deg, #000 calc(100% - 36px), transparent)",\n          maskImage:"linear-gradient(90deg, #000 calc(100% - 36px), transparent)" } : {}) }}>\n        {FILTERS', '...(vpD.isCompact ? { flexWrap:"wrap" } : {}) }}>\n        {FILTERS'],
  ["room: timeline, name of a site", 'width:NAMEW, boxSizing:"border-box", background:T.card2,', 'width: isCompact ? 230 : NAMEW, boxSizing:"border-box", background:T.card2,'],
  ["room: inventory, names", 'name={r.ai?.plain_name || r.description} lines={1}', 'name={r.ai?.plain_name || r.description} lines={window.innerWidth < 1240 ? 3 : 2}'],
  ["room: inventory, where it comes from", '<span style={{ ...TYPE.caption, color: T.muted, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "100%" }}>\n              {r.supplier_name', '<span style={{ ...TYPE.caption, color: T.muted, minWidth: 0, maxWidth: "100%", lineHeight: 1.45 }}>\n              {r.supplier_name'],
  ["room: benefits, figures", 'fontSize: typeof val === "string" ? 14.5 : 12.5, lineHeight: 1.25', 'fontSize: typeof val === "string" ? (window.innerWidth < 400 ? 12.5 : 14.5) : 12.5, lineHeight: 1.25'],
  ["room: gallery, names", 'fontWeight: 600, overflow: "hidden",\n            textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.projects?.name}', 'fontWeight: 600, lineHeight: 1.3, textWrap: "balance" }}>{item.projects?.name}'],
  ["room: gallery, place and day", 'fontSize: 10.5, marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>\n            {item.projects?.campus}', 'fontSize: 10.5, marginTop: 1 }}>\n            {item.projects?.campus}'],
  ["room: achievements, names of the people", 'fontSize: big ? 12 : 10.5, fontWeight: 700, color: T.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}', 'fontSize: big ? 12 : 10.5, fontWeight: 700, color: T.text, lineHeight: 1.3 }}>{label}'],
  ["room: project, paid", 'label: vpD.isCompact ? "Paid" : "Payments made"', 'label: vpD.width < 1200 ? "Paid" : "Payments made"'],
  ["room: project, small heads", 'textTransform:"uppercase", letterSpacing:0.8, fontWeight:700, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{x.label}', 'textTransform:"uppercase", letterSpacing: vpD.isMobile ? 0.2 : 0.8, fontWeight:700, whiteSpace:"nowrap" }}>{x.label}'],
  ["room: project, facts", '<span style={{ fontWeight:600, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{v || "—"}</span>', '<span style={{ fontWeight:600, lineHeight:1.35 }}>{v || "—"}</span>'],
  ["room: responsibilities, names", /lineHeight:1\.(3|35),\s*overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" \}\}>/g, 'lineHeight:1.$1 }}>'],
  ["room: updates, names", 'fontSize:12.5, fontWeight:600, color:T.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{p.name}', 'fontSize:12.5, fontWeight:600, color:T.text, lineHeight:1.3 }}>{p.name}'],
  ["room: timeline, names of projects", ': { textOverflow:"ellipsis", whiteSpace:"nowrap" }) }}>', ': { display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", lineHeight:1.2 }) }}>'],
  ["room: timeline, room for two lines", 'const ROWH  = isCompact ? 32 : 36;', 'const ROWH  = isCompact ? 32 : window.innerWidth < 1366 ? 48 : 36;'],
  ["room: projects, year", 'sort:"fiscal_year", min:92', 'sort:"fiscal_year", min:104'],
  // The bars were drawn for a track 20 px longer than it is, so the last ones ran out of the table.
  ["room: plan, bars within their track", /\/axis\.span\*BAR\b/g, "/axis.span*(BAR-20)"],
  ["proposals: waiting on the PMO", 'background: strong ? `linear-gradient(135deg, ${color}, ${BRAND.goldDeep})` : `${color}${T.badge}`,\n    color: strong ? BRAND.navyDeep', 'background: strong ? color : `${color}${T.badge}`,\n    color: strong ? __dmInk(color)'],
  ["room: project, seven figures in one row", '"repeat(auto-fit, minmax(112px, 1fr))",\n      }}>\n        {[\n          { label:"Released"', 'vpD.width < 1180 ? "repeat(auto-fit, minmax(84px, 1fr))" : "repeat(auto-fit, minmax(112px, 1fr))",\n      }}>\n        {[\n          { label:"Released"'],
  // ── all projects: the list's columns follow the window, so that a name keeps its place at 1024 ──
  ["room: all projects, year", 'width: "clamp(90px, 6.9vw, 100px)"', 'width: "clamp(72px, 6.9vw, 100px)"'],
  ["room: all projects, site", 'width: "clamp(124px, 9.8vw, 146px)"', 'width: "clamp(98px, 9.8vw, 146px)"'],
  ["room: all projects, released", 'width: "clamp(94px, 7.2vw, 106px)"', 'width: "clamp(82px, 7.2vw, 106px)"'],
  ["room: all projects, bars", 'width: "clamp(268px, 21.2vw, 320px)"', 'width: "clamp(236px, 21.2vw, 320px)"'],
  ["room: all projects, year beside the site", '<Site T={T} r={r} q={q} /></div>{r.org && <div style={{ color: T.muted }}>{r.org}</div>}</>', '<Site T={T} r={r} q={q} /></div>{r.org && <div style={{ color: T.muted }}>{r.org}</div>}<div data-year-in="" style={{ display:"none" }}><Year T={T} r={r} /></div></>'],
  ["room: all projects, state", 'width: "clamp(152px, 11.2vw, 162px)"', 'width: "clamp(138px, 11.2vw, 162px)"'],
  ["room: workspace, roles of the team", 'filter: "brightness(1)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>', 'lineHeight: 1.3 }}>'],
  ["room: people, day they joined", 'flex:1, minWidth:0, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{joined(', 'flex:1, minWidth:0, lineHeight:1.3 }}>{joined('],
  // Five stages in half the picture: their short words, so that the last one stays on the page.
  ["room: imperial, five stages in one row", '${q.s === "N" ? `<u>${STAGE.N}</u>', '${stages.length > 4 ? { N: "Not submitted", I: "Submitted", D: "Finance", E: "Executive", M: "Management" }[q.s] : q.s === "N" ? `<u>${STAGE.N}</u>'],
  // Phone: search, filters and the download stand in one row.
  ["room: projects, search on a phone", 'data-tour="projects-search"\n          style={{ flex:"1 1 210px", maxWidth:280 }}', 'data-tour="projects-search"\n          style={vpP.isCompact ? { flex:"1 1 170px", minWidth:0, maxWidth:"none" } : { flex:"1 1 210px", maxWidth:280 }}'],
  ["room: projects, download on a phone", '{activeFilterCount || search.trim() ? `Export ${sorted.length}` : "Export all"}', '{vpP.width < 640 && !isPMO ? null : activeFilterCount || search.trim() ? `Export ${sorted.length}` : "Export all"}'],
  ["room: projects, hint on a phone", 'onClear={() => setSearch("")} placeholder="Search name or project ID…"', 'onClear={() => setSearch("")} placeholder={vpP.width < 640 && !isPMO ? "Search projects…" : "Search name or project ID…"}'],
  ["room: past projects, longest open", 'overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{oldest.r.name}</span>', 'minWidth:0 }}>{oldest.r.name}</span>'],
  ["room: investments, columns that fit", 'data-list="investments" onRowClick={(p) => onSelectProject?.(p.id)}\n            columns={[', 'data-list="investments" onRowClick={(p) => onSelectProject?.(p.id)}\n            columns={((list) => (vpI.width < 1180 ? list.filter((c) => !["n", "req"].includes(c.key)).map((c) => (c.key === "name" ? { ...c, width:"38%" } : c.key === "stage" ? { ...c, width:124 } : c)) : list))(['],
  ["room: investments, columns that fit, end", 'move(p.id, "capex");\n                  }} />\n                </RowActions>) }] : []),\n            ]} />', 'move(p.id, "capex");\n                  }} />\n                </RowActions>) }] : []),\n            ])} />'],
  ["room: investments, width of the table", 'minWidth={860} style={{ borderRadius:0 }}\n            data-list="investments"', 'minWidth={vpI.width < 1180 ? 0 : 860} style={{ borderRadius:0 }}\n            data-list="investments"'],
];
