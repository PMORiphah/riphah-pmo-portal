// Portfolio demo build rules: what a careful visitor found on the pages on the last evening. [name, pattern, replacement], see brand.mjs.
// They run after all others, so they name the text the earlier rules wrote.
const lines = (n) => `\${fmt(${n})} line\${${n} === 1 ? "" : "s"}`;
export const EVENING_RULES = [
  // ── Project Cashflows: what is released follows the filters and the search, like every other figure of the page ──
  ["evening: cashflows, released, all", "const [rel, setRel]     = useState([]);", "const [relAll, setRel] = useState([]);"],
  ["evening: cashflows, released, ids", "portfolio=eq.capex&select=name,amount_released,budget_release_date", "portfolio=eq.capex&select=id,name,amount_released,budget_release_date"],
  ["evening: cashflows, released, shown", '  const inv = useMemo(() => shown.filter(r => r.bucket === "investment"), [shown]);\n',
    `  const inv = useMemo(() => shown.filter(r => r.bucket === "investment"), [shown]);
  // Released: every CAPEX project, or with a filter or a search only the projects whose plan rows are shown.
  const filtered = !!(q || campus || ptype || prio);
  const rel = useMemo(() => {
    if (!filtered) return relAll;
    const ids = new Set(cap.map(r => r.project_id).filter(Boolean));
    return relAll.filter(p => ids.has(p.id));
  }, [relAll, cap, filtered]);
`],
  ["evening: cashflows, filtered once", '  const filtered = !!(q || campus || ptype || prio);\n  // Headline', "  // Headline"],
  // A part of the plan need not have a row in every month: the line of the releases runs over all months from the first to the last
  // (today among them), so that no release falls between two months of the plan.
  ["evening: cashflows, months of a part", `    let run = 0;
    return monthly.map(x => {
      run += m[x.month] || 0;`, `    let run = 0;
    if (filtered) {
      if (!monthly.length) return [];
      const plan = Object.fromEntries(monthly.map(x => [x.month, x.cumulative]));
      const all = [...Object.keys(plan), ...Object.keys(m), new Date().toISOString().slice(0, 8) + "01"].sort(), out = [];
      let [y, mo] = all[0].split("-").map(Number), planned = 0;
      for (let k = all[0]; k <= all[all.length - 1]; k = \`\${y}-\${String(mo).padStart(2, "0")}-01\`) {
        planned = plan[k] ?? planned; run += m[k] || 0;
        out.push({ label:mLabel(k), key:k.slice(0, 7), planned, actual:run });
        if (++mo > 12) { mo = 1; y++; }
      }
      return out;
    }
    return monthly.map(x => {
      run += m[x.month] || 0;`],
  ["evening: cashflows, months follow", "  }, [monthly, rel]);\n\n  const CUT_KEY", "  }, [monthly, rel, filtered]);\n\n  const CUT_KEY"],
  ["evening: cashflows, nothing released", "footer={releaseLine(rel)}", 'footer={filtered && !rel.length ? (cap.length ? "No budget is released yet for the projects shown." : "No project matches the search and filters.") : releaseLine(rel)}'],
  ["evening: cashflows, nothing to compare", "nothing = (noDates && !totals.drawn) || ", "nothing = ((noDates || !totals.capexTotal) && !totals.drawn) || "],
  ["evening: cashflows, no accreditation", "heaviest load at ${fmtM(totals.peak.total)} · Accreditation is ${pctPmdc.toFixed(1)}% of the CAPEX total, concentrated in ${pmdcMonthly.length} month${pmdcMonthly.length === 1 ? \"\" : \"s\"}`",
    'heaviest load at ${fmtM(totals.peak.total)}${pmdcMonthly.length ? ` · Accreditation is ${pctPmdc.toFixed(1)}% of the CAPEX total, concentrated in ${pmdcMonthly.length} month${pmdcMonthly.length === 1 ? "" : "s"}` : ""}`'],
  ["evening: cashflows, accreditation card", 'insight={`Counted inside the CAPEX total, shown here on its own · ${pmdcMonthly.length} month${pmdcMonthly.length===1?"":"s"} and then complete`}',
    'insight={pmdcMonthly.length ? `Counted inside the CAPEX total, shown here on its own · ${pmdcMonthly.length} month${pmdcMonthly.length===1?"":"s"} and then complete` : "None of the projects shown belongs to it"}'],

  // ── Month by month: all bars begin and end alike; on a phone a project's name has its own line and its amount stands whole ──
  ["evening: months, arrow", "{open ? <ChevronDown size={14} color={T.muted} /> : <ChevronRight size={14} color={T.muted} />}\n                    <span style={{ fontSize:13, fontWeight:600, color:T.text, width: isCompact ? 54 : 72, flexShrink:0,",
    "{open ? <ChevronDown size={14} color={T.muted} style={{ flexShrink:0 }} /> : <ChevronRight size={14} color={T.muted} style={{ flexShrink:0 }} />}\n                    <span style={{ width: isCompact ? 50 : 112, flexShrink:0, display:\"flex\", flexDirection: isCompact ? \"column\" : \"row\", alignItems: isCompact ? \"flex-start\" : \"center\", gap: isCompact ? 2 : 10 }}>\n                    <span style={{ fontSize:13, fontWeight:600, color:T.text, whiteSpace:\"nowrap\","],
  ["evening: months, Now has its place", 'padding:"1px 8px", borderRadius:R.pill, marginLeft:-6, flexShrink:0 }}>Now</span>\n                    )}', 'padding:"1px 8px", borderRadius:R.pill, flexShrink:0 }}>Now</span>\n                    )}\n                    </span>'],
  ["evening: months, the amount", '<span style={{ fontSize:13, fontWeight:700, color:T.text, width:86, textAlign:"right" }}>', '<span style={{ fontSize:13, fontWeight:700, color:T.text, width: isCompact ? 66 : 86, textAlign:"right", whiteSpace:"nowrap", flexShrink:0 }}>'],
  ["evening: months, more room", "padding:`${SP.sm}px 14px ${SP.md}px 42px` }}>\n                      {lines.map(", "padding: isCompact ? `${SP.sm}px 14px ${SP.md}px` : `${SP.sm}px 14px ${SP.md}px 42px` }}>\n                      {lines.map("],
  ["evening: months, the bar beside a name", "<span style={{ width:3, height:15, borderRadius:2, flexShrink:0,\n                            background: l.bucket", "<span style={{ width:3, height: isCompact ? 30 : 15, borderRadius:2, flexShrink:0,\n                            background: l.bucket"],
  ["evening: months, name on its own line", `                          <span style={{ flex:1, fontSize:12, color:T.textSoft, overflow:"hidden",
                            textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{l.project_name}</span>
                          <span style={{ ...TYPE.caption, color:T.dim, flexShrink:0 }}>{l.campus}</span>
                          {l.bucket === "pmdc" && (`, `                          {isCompact ? (
                            <span data-cf-line="" style={{ flex:1, minWidth:0, lineHeight:1.35 }}>
                              <span style={{ fontSize:13, color:T.text, display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden", overflowWrap:"anywhere" }}>{l.project_name}</span>
                              <span style={{ ...TYPE.caption, color:T.muted, display:"block", marginTop:1 }}>{l.campus}{l.bucket === "pmdc" ? <> · <span style={{ color:T.textOf(DATA.warning), fontWeight:600 }}>Accreditation</span></> : null}</span>
                            </span>
                          ) : (<>
                          <span style={{ flex:1, fontSize:12, color:T.textSoft, overflow:"hidden",
                            textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{l.project_name}</span>
                          <span style={{ ...TYPE.caption, color:T.dim, flexShrink:0 }}>{l.campus}</span>
                          </>)}
                          {l.bucket === "pmdc" && !isCompact && (`],
  ["evening: months, a project's amount", `<span style={{ fontSize:12, fontWeight:600, color:T.text, width:78,
                            textAlign:"right", flexShrink:0 }}>`, `<span style={{ fontSize: isCompact ? 13 : 12, fontWeight:600, color:T.text, width: isCompact ? "auto" : 78, whiteSpace:"nowrap",
                            textAlign:"right", flexShrink:0 }}>`],

  // ── Planned against actual (dashboard and cash flows): on a phone the legend takes the lines it needs, the chart begins below it ──
  ["evening: legend above the plot", '<Legend verticalAlign="top" align="right" height={26} iconType="plainline"', '<Legend verticalAlign="top" align="right" height={isMobile ? undefined : 26} iconType="plainline"'],

  // ── Projects office workspace ──
  ["evening: workspace, room for the last label", "margin={{ top: 2, right: 30, left: 8, bottom: 0 }} barCategoryGap={8} barSize={14}", "margin={{ top: 2, right: 54, left: 8, bottom: 0 }} barCategoryGap={8} barSize={14}"],
  ["evening: workspace, last 7 days", 'label="Completed this week"', 'label="Completed, last 7 days"'],
  ["evening: workspace, last 7 days, team", '[teamWeek, "done this week", "#7FE8D4"]', '[teamWeek, "done in 7 days", "#7FE8D4"]'],
  ["evening: workspace, last 7 days, a person", "${x.week} done this week. Go to the list", "${x.week} done in the last 7 days. Go to the list"],
  ["evening: workspace, last 7 days, the list", "${x.week} completed this week${", "${x.week} completed in the last 7 days${"],
  ["evening: workspace, last 7 days, its heading", "Completed this week · late</div>", "Completed, last 7 days · late</div>"],
  ["evening: achievements, busiest months", '`${busiestM.m.name} was the busiest month with ${busiestM.n} · stacked by category`', `(() => {
              const LONG = { Jan:"January", Feb:"February", Mar:"March", Apr:"April", Jun:"June", Jul:"July", Aug:"August", Sep:"September", Oct:"October", Nov:"November", Dec:"December" };
              const top = byMonth.filter(m => Object.keys(CATS).reduce((x, c) => x + (m[c] || 0), 0) === busiestM.n).map(m => LONG[m.name] || m.name);
              return (top.length === 1 ? \`\${top[0]} was the busiest month with \${busiestM.n} · s\` : top.length < 4 ? \`\${top.slice(0, -1).join(", ")} and \${top[top.length - 1]} were the busiest months, \${busiestM.n} each · s\` : "S") + "tacked by category";
            })()`],

  // ── Windows: Escape closes them all, and a past project's window has the same cross as the others ──
  ["evening: Escape, new user", "const [showPw, setShowPw] = useState(false);\n  const copyLink", "const [showPw, setShowPw] = useState(false);\n  useEscape(onClose, !creating);\n  const copyLink"],
  ["evening: window, new user", 'width:480, maxHeight:"90vh", overflow:"auto", boxShadow:T.shadowLg }}>', 'width:480, maxHeight:"90vh", overflow:"auto", boxShadow:T.shadowLg }} role="dialog" aria-modal="true" aria-label="Create New User">'],
  ["evening: Escape, assign projects", "function AssignProjectsModal({ T, user, projects, selectedIds, onToggle, search, onSearch, saving, onSave, onClose }) {", "function AssignProjectsModal({ T, user, projects, selectedIds, onToggle, search, onSearch, saving, onSave, onClose }) {\n  useEscape(onClose, !saving);"],
  ["evening: window, assign projects", 'width:460, maxHeight:"85vh", overflow:"auto", boxShadow:T.shadowLg }}>', 'width:460, maxHeight:"85vh", overflow:"auto", boxShadow:T.shadowLg }} role="dialog" aria-modal="true" aria-label={`Assign projects: ${user.username}`}>'],
  ["evening: Escape, a tour's steps", "function TourDetail({ T, who, steps, marks, onClose }) {", "function TourDetail({ T, who, steps, marks, onClose }) {\n  useEscape(onClose);"],
  ["evening: past projects, imports", 'import { Select, Input, Button, Surface, Tabs, CAN_HOVER, EmptyState } from "./ui.jsx";', 'import { Select, Input, Button, IconButton, Surface, Tabs, CAN_HOVER, EmptyState } from "./ui.jsx";\nimport { useEscape } from "./useEscape.js";'],
  ["evening: Escape, a past project", "    setBusy(false);\n  };\n  const inp = { background:T.inputBg, border:`1px solid ${T.inputBorder}`, borderRadius:R.sm,\n    padding:\"8px 10px\", fontSize:13, color:T.text, fontFamily:TYPE.body.fontFamily,\n    outline:\"none\"",
    "    setBusy(false);\n  };\n  useEscape(onClose, !busy);\n  const inp = { background:T.inputBg, border:`1px solid ${T.inputBorder}`, borderRadius:R.sm,\n    padding:\"8px 10px\", fontSize:13, color:T.text, fontFamily:TYPE.body.fontFamily,\n    outline:\"none\""],
  ["evening: Escape, import of past projects", "  const noPm = parsed?.rows.filter(r => !r.pm_user_id).length || 0;\n", "  const noPm = parsed?.rows.filter(r => !r.pm_user_id).length || 0;\n  useEscape(onClose, !busy);\n"],
  ["evening: a past project, the cross", `        <div style={{ ...TYPE.display, fontSize:17, color:T.text, marginBottom:4 }}>Edit past project</div>`,
    `        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:SP.md, marginBottom:4 }}>
          <div style={{ ...TYPE.display, fontSize:17, color:T.text }}>Edit past project</div>
          <IconButton T={T} icon={X} onClick={onClose} disabled={busy} title="Close" aria-label="Close" />
        </div>`],

  // ── Room ──
  ["evening: report, the note's line", 'borderBottom:`1px solid ${T.border}`, background:T.surface, display:"flex", gap:SP.sm, alignItems:"center" }}>\n          <span style={{ ...TYPE.label, color:T.muted, whiteSpace:"nowrap" }}>PMO note', 'borderBottom:`1px solid ${T.border}`, background:T.surface, display:"flex", flexWrap:"wrap", gap:SP.sm, alignItems:"center" }}>\n          <span style={{ ...TYPE.label, color:T.muted, whiteSpace:"nowrap" }}>PMO note'],
  ["evening: report, the note's box", "style={{ flex:1, background:T.inputBg, border:`1px solid ${T.inputBorder}`, borderRadius:R.md, padding:\"7px 11px\"", "style={{ flex: isMobile ? \"1 1 100%\" : 1, minWidth:0, boxSizing:\"border-box\", background:T.inputBg, border:`1px solid ${T.inputBorder}`, borderRadius:R.md, padding:\"7px 11px\""],
  ["evening: users, a short heading", '<th style={th} data-col="assigned">Assigned Projects</th>', '<th style={th} data-col="assigned">Projects</th>'],

  // ── Words ──
  // Read when the title is drawn: the visitor changes the role without loading the page again.
  ["evening: projects, the manager's own", /proj: \{ title:"Projects",(\s+)subtitle: ([^}]*?) \},/, 'proj: { title:"Projects",$1get subtitle() { return $2; } },'],
  ["evening: inventory, one line", /\$\{fmt\(([\w.]+)\)\} lines/g, (_, n) => lines(n)],
  ["evening: inventory, one item", '"equipment & asset lines" : f.type === "goods" ? "goods lines" : f.type === "all" ? "PO lines" : `${(CLASS_LABEL[f.type] || "").toLowerCase()} lines`}',
    '`equipment & asset ${kpi.lines === 1 ? "line" : "lines"}` : `${f.type === "goods" ? "goods" : f.type === "all" ? "PO" : f.type === "service" ? "service" : (CLASS_LABEL[f.type] || "").toLowerCase()} ${kpi.lines === 1 ? "line" : "lines"}`}'],
  ["evening: inventory, one project", 'sub="SAP projects with these lines"', 'sub={`SAP project${kpi.projects === 1 ? "" : "s"} with ${kpi.lines === 1 ? "this line" : "these lines"}`}'],
  ["evening: inventory, one supplier", 'sub="vendors on the POs"', 'sub={kpi.suppliers === 1 ? "vendor on the POs" : "vendors on the POs"}'],
  ["evening: inventory charts, one line", /\$\{([\w.?[\]]+\.lines)\} lines/g, '${$1} line${$1 === 1 ? "" : "s"}'],
  ["evening: inventory charts, one line, drawn", /\{(hs\.lines|health\.stillLines)\} lines/g, '{$1} line{$1 === 1 ? "" : "s"}'],

  // ── "Make it yours": the monthly report and the e-mails carry the visitor's own colours (window.__DEMO_BRAND__.paper, src/demoBrand.js) ──
  ["evening: report, own colours", 'amber:"#B9771C", blue:"#2C6FB0" };', 'amber:"#B9771C", blue:"#2C6FB0", lit:"#F3C877", tint:"#FDF8EE", ...window.__DEMO_BRAND__?.paper };'],
  ["evening: report, light accent", 'marginTop:2, color:"#F3C877", fontWeight:600 }}>{f.period}', "marginTop:2, color:C.lit, fontWeight:600 }}>{f.period}"],
  ["evening: report, soft accent", 'borderLeft:`4px solid ${C.gold}`, background:"#FDF8EE", padding:"10px 14px"', "borderLeft:`4px solid ${C.gold}`, background:C.tint, padding:\"10px 14px\""],
  ["evening: report, this month", 'm.ym === f.ym ? { background:"#FDF8EE" }', "m.ym === f.ym ? { background:C.tint }"],
  ["evening: report, today's mark", 'relBar:C.teal, mark:"#FDF8EE"', "relBar:C.teal, mark:C.tint"],
  ["evening: report, bars by month", '" (dashed) and released (gold)"}, ', '` (dashed) and released (${window.__DEMO_BRAND__?.paper ? "solid" : "gold"})`}, '],
  ["evening: report, bars of the sites", '"CAPEX; approved = stage Approved or Closed · bars: approved (gold) against DF Recommended · released is not in your list" : "CAPEX; approved = stage Approved or Closed · bars: approved (gold) and released (teal) against DF Recommended"', '`CAPEX; approved = stage Approved or Closed · bars: approved (${window.__DEMO_BRAND__?.paper ? "accent colour" : "gold"}) against DF Recommended · released is not in your list` : `CAPEX; approved = stage Approved or Closed · bars: approved (${window.__DEMO_BRAND__?.paper ? "accent colour" : "gold"}) and released (teal) against DF Recommended`'],
  ["evening: report, plan line on white", "line:T.border, plan:T.blueBright, rel:T.gold,", 'line:T.border, plan:(T.mode === "light" && window.__DEMO_BRAND__?.paper?.navy) || T.blueBright, rel:T.gold,'],
  ["evening: report, small cover", "${BRAND.navy} 60%, #23306B 100%)", '${BRAND.navy} 60%, ${window.__DEMO_BRAND__?.paper && !window.__PMO_THEME__ ? BRAND.navy : "#23306B"} 100%)'],
  ["evening: welcome e-mail, own colours", 'const NAVY = "#185078", INK = "#0D1929", BODY = "#3A5068", MUTED = "#7A98AE", GOLD = "#D89840", PANEL = "#F2F8FC", LINE = "#DDE8F4";',
    'const OWN: any = (globalThis as any).__DEMO_BRAND__?.paper || {};\nconst NAVY = OWN.navy || "#185078", INK = "#0D1929", BODY = "#3A5068", MUTED = "#7A98AE", GOLD = OWN.gold || "#D89840", ON_GOLD = OWN.onGold || INK, PANEL = OWN.panel || "#F2F8FC", LINE = "#DDE8F4";'],
  ["evening: welcome e-mail, button", "font:700 15px ${FONT};color:${INK};text-decoration:none;border-radius:8px;", "font:700 15px ${FONT};color:${ON_GOLD};text-decoration:none;border-radius:8px;"],
  ["evening: welcome e-mail, numbers", /(badge\([^\n]{1,40}?), GOLD, INK, 26\)/g, "$1, GOLD, ON_GOLD, 26)"],
  ["evening: welcome e-mail, pointers", '<b style="color:#B8741A;', '<b style="color:${OWN.goldInk || "#B8741A"};'],
  ["evening: welcome e-mail, note", "border-left:4px solid ${GOLD};background:#FDF8EE;", 'border-left:4px solid ${GOLD};background:${OWN.tint || "#FDF8EE"};'],
  ["evening: welcome e-mail, on the phone", /<b style="color:#F3C877;">/g, '<b style="color:${OWN.lit || "#F3C877"};">'],
  ["evening: update e-mail, own colours", 'const FONT = "Arial,Helvetica,sans-serif", NAVY = "#185078", INK = "#0D1929", BODY = "#3A5068",\n  MUTED = "#7A98AE", GOLD = "#D89840", RULE', 'const OWN: any = (globalThis as any).__DEMO_BRAND__?.paper || {};\nconst FONT = "Arial,Helvetica,sans-serif", NAVY = OWN.navy || "#185078", INK = "#0D1929", BODY = "#3A5068",\n  MUTED = "#7A98AE", GOLD = OWN.gold || "#D89840", ON_GOLD = OWN.onGold || INK, RULE'],
  ["evening: update e-mail, button", "font-size:14.5px;font-weight:700;color:${INK};text-decoration:none", "font-size:14.5px;font-weight:700;color:${ON_GOLD};text-decoration:none"],

  // ── a currency never stands at the end of a line with its amount on the next ("48 projects, USD / 4.47M recommended") ──
  ["evening: headings, currency beside its amount", 'color:fg, overflowWrap:"anywhere" }}>{title}</h2>}', 'color:fg, overflowWrap:"anywhere" }}>{typeof title === "string" ? title.replace(/PKR (?=[-−]?\\d)/g, "PKR\\u00a0") : title}</h2>}'],

  // ── between 1024 and 1180 px the filters of Performance and the line beside them need two rows ──
  ["evening: performance filters wrap", 'background:T.surface, display:"flex", gap:6, flexShrink:0, alignItems:"center", boxShadow:T.shadowSm,', 'background:T.surface, display:"flex", flexWrap: vpD.isCompact ? "nowrap" : "wrap", gap:6, flexShrink:0, alignItems:"center", boxShadow:T.shadowSm,'],

  // ── a list that runs over years: the months of the time axis keep apart ──
  ["evening: months of a long axis", 'axisLine={{ stroke:T.border }} interval={isMobile ? "preserveStartEnd" : 0} dy={4} />\n        <YAxis tick={axisStyle(T)} tickLine={false} axisLine={false}\n          tickFormatter={fmt} width={isMobile ? 52 : 60} />', 'axisLine={{ stroke:T.border }} interval={isMobile || rawData?.length > 16 ? "preserveStartEnd" : 0} minTickGap={isMobile ? 5 : 18} dy={4} />\n        <YAxis tick={axisStyle(T)} tickLine={false} axisLine={false}\n          tickFormatter={fmt} width={isMobile ? 52 : 60} />'],

  // ── the edit window belongs to its card: closing it must also close the card's hint, else it covers the heading ──
  ["evening: hint goes with the edit window", "const [penFocus, setPenFocus] = useState(false);", "const [penFocus, setPenFocus] = useState(false);\n  useEffect(() => { setHover(false); }, [editing]);"],
];
