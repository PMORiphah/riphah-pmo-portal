// Portfolio demo build rules: reading in all six looks (29 December 2026). The portal's bright colours were chosen for its dark
// page; this file sees to it that a colour used for words can be read on the ground it stands on. Bars, dots and tints keep it.
//   __dmInk(shape)    dark ink or white, whichever reads better on a shape of that colour (src/demoLooks.js)
//   __dmLit(colour)   the same hue, light enough for words on the panels that are navy in every look

export const CONTRAST_RULES = [
  // ── the root: words in a colour, on a dark page. The brand blue marks what is chosen, so it becomes the lightest of all. ──
  ["dark looks: colours as words", "  textOf: (c) => c,\n", "  textOf: (c) => globalThis.__dmWord(c, c === BRAND.blue ? 7 : __TH ? 5.2 : 5.6),\n"],
  ["tabs: count of the open tab", ": on ? T.blueBright : T.dim,\n                  fontVariantNumeric", ": T.textSoft,\n                  fontVariantNumeric"],

  // ── light looks: bright figures on white ──
  ["performance: indices", ">= 0.95 ? EMERALD : parseFloat(v) >= 0.85 ? AMBER : ROSE;", ">= 0.95 ? T.textOf(EMERALD) : parseFloat(v) >= 0.85 ? T.textOf(AMBER) : T.textOf(ROSE);"],
  ["performance: variances", "const varClr = v => v == null ? T.dim : parseFloat(v) >= 0 ? EMERALD : ROSE;", "const varClr = v => v == null ? T.dim : parseFloat(v) >= 0 ? T.textOf(EMERALD) : T.textOf(ROSE);"],
  ["performance: count in a filter", '{f.label} <span style={{ opacity:0.6, fontVariantNumeric:"tabular-nums" }}>', '{f.label} <span style={{ fontVariantNumeric:"tabular-nums" }}>'],
  ["financials: figures", 'color:vc||T.text, textAlign:"right"', 'color: vc && vc !== T.text && vc !== T.dim ? T.textOf(vc) : vc||T.text, textAlign:"right"'],
  ["updates: open tab", "color:view===tab.id?GOLD:T.muted, fontSize:12.5", "color:view===tab.id?(T.goldText || GOLD):T.muted, fontSize:12.5"],
  ["updates: count on the tab", 'background:ROSE, color:"#fff", fontSize:10, fontWeight:700, padding:"1px 6px"', 'background:ROSE, color:__dmInk(ROSE), fontSize:10, fontWeight:700, padding:"1px 6px"'],
  ["updates: filters with nothing in them", "(k !== \"all\" && !n ? T.dim : T.muted), opacity: k !== \"all\" && !n && !on ? 0.6 : 1 }}>", "T.muted, opacity:1 }}>"],
  ["updates: count in a filter", '{label}<span style={{ fontVariantNumeric:"tabular-nums", opacity:0.8 }}>{n}</span>', '{label}<span style={{ fontVariantNumeric:"tabular-nums" }}>{n}</span>'],
  ["plan: state of a task", "background:`${st.color}1E`, color:st.color, whiteSpace", "background:`${st.color}1E`, color:T.textOf(st.color), whiteSpace"],
  ["report: state in the bar", "style={{ color:chip[1], fontWeight:700 }}", "style={{ color:T.textOf(chip[1]), fontWeight:700 }}"],
  ["reports: state in the list", /color:\s?tag\[1\]/g, "color:T.textOf(tag[1])"],
  ["reports: months to come", "opacity: future ? 0.55 : 1, minWidth:0 }}>", "opacity:1, minWidth:0 }}>"],
  ["report: months to come in its chart", "<g key={m.ym} opacity={fut ? 0.55 : 1}>", "<g key={m.ym} opacity={fut ? 0.92 : 1}>"],
  ["report: small print", 'body:"#33475B", muted:"#6B8299"', 'body:"#33475B", muted:"#53697F"'],
  ["report: the look's own ground behind the sheets", 'background: T.mode === "dark" ? "#0A1424" : "#DCE4EE" }}>', 'background: window.__PMO_THEME__ ? (T.pageAlt || T.page) : T.mode === "dark" ? "#0A1424" : "#DCE4EE" }}>'],
  ["sites compared: small hints", /<span style=\{\{ opacity: \.(?:65|7) \}\}>/g, "<span>"],

  // ── words and marks on a coloured shape: dark ink or white, by the shape ──
  ["chips: full", 'color: solid ? "#fff" : T.textOf(c)', "color: solid ? __dmInk(c) : T.textOf(c)"],
  ["purchase: badge", 'color: "#fff", boxShadow: `0 10px 22px -12px ${status.c}`', "color: __dmInk(status.c), boxShadow: `0 10px 22px -12px ${status.c}`"],
  ["purchase: badge, one colour", "background: `linear-gradient(140deg, ${status.c}, ${status.c}99)`,", "background: status.c,"],
  ["project risks: owner", 'fontSize: 10, fontWeight: 800, color: "#fff", background: risk.owner ? (T.blue || "#185078") : T.border', 'fontSize: 10, fontWeight: 800, color: risk.owner ? __dmInk(T.blue) : T.text, background: risk.owner ? __dmKey(T.blue) : T.border'],
  ["purchase: step done", '{s.done ? <Check size={12} color="#fff" strokeWidth={3} />', "{s.done ? <Check size={12} color={__dmInk(s.c)} strokeWidth={3} />"],
  ["purchase: who made it", 'fontWeight: 800, color: "#fff", background: mc }}', "fontWeight: 800, color: __dmInk(mc), background: mc }}"],
  ["purchase waiting: badge", 'const c = "#E5484D";\n  return (\n    <span data-pending-pr=""', 'const c = "#CF333B";\n  return (\n    <span data-pending-pr=""'],
  ["bell: initials", 'color:"#fff", background:`linear-gradient(135deg, ${BRAND.blueBright}, ${BRAND.blue})` }}>{nameInitials(who', 'color:__dmInk(BRAND.blueBright), background:BRAND.blueBright }}>{nameInitials(who'],
  ["people: discs, whole colour", /`linear-gradient\(140deg, \$\{(P\.rc\.c|rc\.c|roleHue \|\| DATA\.neutral)\}, \$\{\(?\1\)?\}66\)`/g, "__dmKey($1)"],
  ["goals: tick", '{t.done ? <Check size={13} color="#fff" strokeWidth={3} />', "{t.done ? <Check size={13} color={__dmInk(DATA.positive)} strokeWidth={3} />"],
  ["goals: disc in its ring", 'color: "#fff", letterSpacing: 0.3,\n', "color: __dmInk(m.color), letterSpacing: 0.3,\n"],
  ["goals: disc in its ring, full colour", 'm.kind === "member" ? `linear-gradient(140deg, ${m.color}, ${m.color}aa)` : `linear-gradient(140deg, ${m.color}, ${BRAND.blue})`,\n          boxShadow', "`linear-gradient(0deg, ${__dmKey(m.color)}, ${__dmKey(m.color)})`,\n          boxShadow"],
  ["goals: list icon in its ring", '<Icon size={Math.round(inner * 0.46)} color="#fff" />', "<Icon size={Math.round(inner * 0.46)} color={__dmInk(m.color)} />"],
  ["goals: disc in the week", 'placeItems: "center", fontSize: 9, fontWeight: 800,\n              background: x.m.kind === "member" ? `linear-gradient(140deg, ${x.m.color}, ${x.m.color}aa)` : `linear-gradient(140deg, ${x.m.color}, ${BRAND.blue})` }}>',
    'placeItems: "center", fontSize: 9, fontWeight: 800, color: __dmInk(x.m.color),\n              background: `linear-gradient(0deg, ${__dmKey(x.m.color)}, ${__dmKey(x.m.color)})` }}>'],
  ["goals: list icon in the week", '<ListTodo size={11} color="#fff" />', "<ListTodo size={11} color={__dmInk(x.m.color)} />"],
  ["goals: discs of people", /color: "#fff",(\s*)background: `linear-gradient\(140deg, \$\{m\.color\}, \$\{m\.color\}99\)` \}\}>/g, "color: __dmInk(m.color),$1background: __dmKey(m.color) }}>"],
  ["goals: discs in the history", /color: "#fff",(\s*)background: (s\.key|m\.kind) === "none" \? DATA\.neutral : `linear-gradient\(140deg, \$\{m\.color\}, \$\{m\.color\}99\)` \}\}>/g, 'color: __dmInk($2 === "none" ? DATA.neutral : m.color),$1background: __dmKey($2 === "none" ? DATA.neutral : m.color) }}>'],
  ["goals: disc in the editor", 'fontWeight: 800, color: "#fff", background: l.color }}', "fontWeight: 800, color: __dmInk(l.color), background: __dmKey(l.color) }}"],
  ["goals: chosen person", 'background: on ? m.color : "transparent" }}>{on && <Check size={13} color="#fff"', 'background: on ? m.color : "transparent" }}>{on && <Check size={13} color={__dmInk(m.color)}'],
  ["goals: chosen filter", 'color: on ? "#fff" : T.textSoft, boxShadow: on ? `0 6px 16px -8px ${c}` : "none" }}>', 'color: on ? __dmInk(c) : T.textSoft, boxShadow: on ? `0 6px 16px -8px ${c}` : "none" }}>'],
  ["goals: count in the chosen filter", 'background: on ? "rgba(255,255,255,0.25)" : `${c}1c`, color: on ? "#fff" : T.textOf(c)', 'background: on ? (__dmInk(c) !== "#08111C" ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.3)") : `${c}1c`, color: on ? __dmInk(c) : T.textOf(c)'],
  ["goals: discs beside the bars", 'opacity={0.9} />\n                <text x={-10} y={3} textAnchor="middle" style={{ fontSize: 7.5, fontWeight: 800, fill: "#fff"', '/>\n                <text x={-10} y={3} textAnchor="middle" style={{ fontSize: 7.5, fontWeight: 800, fill: __dmInk(row.color || T.border)'],
  // The strip of the team is navy in every look: a person's colour in its light version, no darkened print colour.
  ["goals: roles on the strip", 'color: x.m.color === BRAND.blueBright ? "#9cc8f2" : x.m.color, fontWeight: 700, marginTop: 1, filter: "brightness(1.25)"', 'color: __dmLit(x.m.color), fontWeight: 700, marginTop: 1, filter: "brightness(1)"'],
  ["achievements: latest, its mark", '<Icon size={14} color="#fff" /></span>', "<Icon size={14} color={__dmInk(c.color)} /></span>"],
  ["achievements: discs beside the bars", 'fontWeight: 800, fill: "#fff", fontFamily: TYPE.body.fontFamily }}>{ini}</text>', "fontWeight: 800, fill: __dmInk(row.color || T.border), fontFamily: TYPE.body.fontFamily }}>{ini}</text>"],
  ["achievements: medals", '<Icon size={MED * 0.46} color="#fff" />', "<Icon size={MED * 0.46} color={__dmInk(c.color)} />"],
  ["achievements: medallions", '<Icon size={compact ? 16 : 18} color="#fff" />', "<Icon size={compact ? 16 : 18} color={__dmInk(c.color)} />"],
  ["achievements: the day, its mark", '<CalendarCheck size={20} color="#fff" />', "<CalendarCheck size={20} color={__dmInk(c.color)} />"],
  ["achievements: people to choose", 'fontSize: 9.5, fontWeight: 800, color: "#fff",\n                    background: team ? `linear-gradient(140deg, ${BRAND.gold}, ${BRAND.goldDeep})` : `linear-gradient(140deg, ${col}, ${col}aa)`, opacity: on ? 1 : 0.75 }}>',
    "fontSize: 9.5, fontWeight: 800, color: __dmInk(team ? BRAND.gold : col),\n                    background: team ? BRAND.gold : col }}>"],
  ["achievements: their discs, a little larger", "const sz = big ? 26 : 22;", "const sz = big ? 28 : 25;"],
  ["achievements: their initials", "fontSize: big ? 10 : 9, fontWeight: 800, color: ", "fontSize: big ? 10 : 8.5, fontWeight: 800, color: "],
  ["achievements: people on a card", /fontWeight: 800, color: "#fff",(\s*border: `2px solid \$\{T\.card\}`, zIndex: 5 - i, position: "relative",\s*)background: k === "team" \? [^\n]*? \}\}>/, 'fontWeight: 800, color: __dmInk(k === "team" ? BRAND.gold : CREDIT_COLOR[k]),$1background: k === "team" ? BRAND.gold : CREDIT_COLOR[k] }}>'],

  // ── PMO Achievements ──
  // The panel stays navy to its right edge, with the gold as a glow in the corner: its small white words are read everywhere.
  ["achievements: gold only in the corner", /radial-gradient\(900px 340px at 100% 0%, \$\{BRAND\.gold\}55, transparent 60%\)/, "radial-gradient(420px 210px at 104% -14%, ${BRAND.gold}40, transparent 68%)"],
  ["achievements: navy to the edge", /linear-gradient\(135deg, \$\{BRAND\.navyDeep\}, \$\{BRAND\.navy\} 62%, \$\{BRAND\.goldDeep \|\|[^}]*\}[^)]*\)/, "linear-gradient(135deg, ${BRAND.navyDeep}, ${BRAND.navy} 78%, ${BRAND.navyDeep})"],
  // Three medals need 81 px. Where a month is narrower they stand in rows of two, and the rows get their height.
  ["milestones: medals in a row", "const perRow = compact ? 2 : 3;", "const perRow = compact || window.innerWidth < 1400 ? 2 : 3;"],
  ["milestones: size of a medal", "const MED = compact ? 22 : 26, CAP", "const MED = compact ? 22 : 25, CAP"],
  ["milestones: gap between medals", 'justifyContent: "center", gap: 5, padding: "0 2px 4px" }}>', 'justifyContent: "center", gap: 3, padding: "0 0 4px" }}>'],
  ["milestones: room above", "return rows ? rows * (MED + 5) + 4 : 4; };", "return rows ? rows * (MED + 3) + 12 : 4; };"],
  ["milestones: months to come", '-4px ${BRAND.gold}88` : "none", opacity: future ? 0.6 : 1 }}>', '-4px ${BRAND.gold}88` : "none" }}>'],
  ["milestones: this month", 'const goldInk = T.mode === "light" ? (T.goldDeep || BRAND.goldDeep) : BRAND.gold;', 'const goldInk = T.mode === "light" ? (T.goldText || BRAND.goldDeep) : BRAND.gold;'],

  // ── buttons that vanished in one look ──
  ["team: edit button", 'color:"#fff", background:"rgba(255,255,255,0.08)", border:"1px solid rgba(255,255,255,0.18)" }}>\n            <Edit2 size={13} />Edit</button>', 'color:"inherit", background:"color-mix(in srgb, currentColor 9%, transparent)", border:"1px solid color-mix(in srgb, currentColor 42%, transparent)" }}>\n            <Edit2 size={13} />Edit</button>'],
  ["project head on a phone: more figures", 'border:0, background:"none", cursor:"pointer", ...TYPE.caption, fontWeight:600, color:T.blueBright }}>', 'border:0, background:"none", cursor:"pointer", ...TYPE.caption, fontWeight:600, color:T.textOf(T.blueBright) }}>'],
  ["bell: counts in its filters", 'opacity:.8 }}>{n}</span></button>', "}}>{n}</span></button>"],
  ["proposal: open it", 'background:T.blue, color:"#fff", textDecoration:"none"', 'background:__dmKey(T.blue), color:__dmInk(T.blue), textDecoration:"none"'],

  ["buttons: the first one of a page", 'primary: { bg: hover ? T.blueBright : T.blue, fg:"#fff"', "primary: { bg: __dmKey(T.blue), fg:__dmInk(__dmKey(T.blue))"],

  // ── small print, one shade stronger ──
  ["project head: approved budget by day", 'heroAccent:  "#96681A"', 'heroAccent:  "#8B5F15"'],
  ["responsibilities: letters and roles", /\bcolor:role\.color\b/g, "color:T.textOf(role.color)"],
  ["responsibilities: open role", "active ? role.color : T.muted", "active ? T.textOf(role.color) : T.muted"],
  ["manager: disc", 'background:"linear-gradient(135deg,"+GOLD+",#8A5810)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, fontWeight:700, color:"#fff"', 'background:GOLD, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, fontWeight:700, color:__dmInk(GOLD)'],
  ["users: ink on a disc", '__dmKey(P.rc.c), color: u.role === "pmo" ? "#20160A" : "#08131F"', '__dmKey(P.rc.c), color: __dmInk(P.rc.c)'],
  ["users: ink on a disc in the list", 'fontSize:11, fontWeight:700, color: u.role === "pmo" ? "#20160A" : "#08131F", flexShrink:0', "fontSize:11, fontWeight:700, color: __dmInk(rc.c), flexShrink:0"],
  ["users: someone who has left", 'filter: u.is_active ? "none" : "grayscale(0.8)" }}>', '...(u.is_active ? {} : { background: `${T.muted}2A`, color: T.text }) }}>'],
  ["users: their card at full strength", "opacity: u.is_active ? 1 : 0.86 }}>", "opacity:1 }}>"],
  ["log: ink on a disc", 'color: roleHue === GOLD ? "#20160A" : "#08131F"', "color: __dmInk(roleHue || DATA.neutral)"],
  ["team: disc, whole colour", "background:`linear-gradient(140deg, ${c}, ${c}88)`,", "background:__dmKey(c),"],
  ["team: ink on a disc", 'color: c === BRAND.gold ? "#20160A" : "#08131F"', "color: __dmInk(c)"],
  ["log: how long ago", "<span style={{ color:T.dim, opacity:0.8 }}> · {timeAgo(e.created_at)}</span>", "<span style={{ color:T.dim }}> · {timeAgo(e.created_at)}</span>"],
  ["gauges: ends of the scale", 'const soft = onDark ? "rgba(255,255,255,0.55)" : T.muted;', 'const soft = onDark ? "rgba(255,255,255,0.74)" : T.muted;'],
  ["gallery: how many photos have it", "{t}<span style={{ opacity:.7, fontWeight:500 }}>{n}</span>", "{t}<span style={{ fontWeight:500 }}>{n}</span>"],
  ["report: line over the title", 'style={{ fontSize:9.5, letterSpacing:3, opacity:.6, textTransform:"uppercase" }}', 'style={{ fontSize:9.5, letterSpacing:3, opacity:.8, textTransform:"uppercase" }}'],
  ["goals: completion", '<div style={{ ...TYPE.label, fontSize: 9.5, color: BRAND.gold }}>Completion</div>', "<div style={{ ...TYPE.label, fontSize: 9.5, color: document.documentElement.dataset.look === \"meridian\" ? BRAND.gold : __dmWord(BRAND.gold, 9) }}>Completion</div>"],
  ["goals: figures that are nought", /"rgba\(255,255,255,0\.(?:5|35|4)\)"(?=\]|, lineHeight: 1 \}| \}\}>\{x\.week)/g, '"rgba(255,255,255,0.72)"'],
  ["achievements: initials that are not cut", "marginLeft: i ? -7 : 0,", "marginLeft: i ? -1 : 0,"],
  ["presentations: label over the title", "...TYPE.label, color: BRAND.gold, letterSpacing: 1.4 }}><Presentation", "...TYPE.label, color: __dmWord(BRAND.gold, 9), letterSpacing: 1.4 }}><Presentation"],
  ["imperial: small print", 'label: { fontFamily: SANS, fontWeight: 700, fontSize: 10.5, letterSpacing: "0.08em" },\n      mono: { fontFamily: MONO, fontWeight: 500, fontVariantNumeric: "tabular-nums", letterSpacing: "0" },\n    },\n    r: { sm: 3, md: 4, lg: 5, xl: 6 },', 'label: { fontFamily: SANS, fontWeight: 700, fontSize: 10.5, letterSpacing: "0.08em" }, caption: { fontSize: 12.5, fontWeight: 500 },\n      mono: { fontFamily: MONO, fontWeight: 500, fontVariantNumeric: "tabular-nums", letterSpacing: "0" },\n    },\n    r: { sm: 3, md: 4, lg: 5, xl: 6 },'],
  ["presentations: present", 'color: "#fff", background: `linear-gradient(135deg, ${BRAND.blue}, ${BRAND.navy})` }}>\n            <Play', 'color: "#fff", background: `linear-gradient(135deg, ${__dmKey(BRAND.blue, true)}, ${BRAND.navy})` }}>\n            <Play'],
  ["inventory: the new year above the bars", ": C_GOLD, fontSize: 10, fontWeight: 700, fontFamily: TYPE.body.fontFamily }} />}", ": C_GOLD, fontSize: 10, fontWeight: 700, fontFamily: TYPE.body.fontFamily, dy: hasToday ? -15 : 0 }} />}"],
  ["presentations: number of slides", 'gap: 5, fontSize: 11, fontWeight: 600, color: "#fff", fontFamily: TYPE.body.fontFamily }}>\n          <Layers', 'gap: 5, padding: "2px 8px", borderRadius: 99, background: "rgba(6,18,32,.72)", fontSize: 11, fontWeight: 600, color: "#fff", fontFamily: TYPE.body.fontFamily }}>\n          <Layers'],

  // ── room ──
  ["goals: purchases, four in a row", 'gridTemplateColumns: compact ? "1fr" : "repeat(auto-fill, minmax(280px, 1fr))"', 'gridTemplateColumns: compact ? "1fr" : "repeat(auto-fill, minmax(250px, 1fr))"'],
  // The photos of a month stand in full rows, each in its own shape, all of a row equally high: no holes, no lonely picture.
  // On a phone an odd last one takes both columns.
  ["gallery: a tile takes the size of its row", "const renderTile = ({ item, i }, n) => {", "const renderTile = ({ item, i }, n, box) => {"],
  ["gallery: and its shape", '...(h ? { height: h, gridRowEnd: `span ${Math.ceil((h + gap) / ROW)}` } : { aspectRatio: String(ratio), marginBottom: gap }),', '...(box || (h ? { height: h, gridRowEnd: `span ${Math.ceil((h + gap) / ROW)}` } : { aspectRatio: String(ratio), marginBottom: gap })),'],
  ["gallery: full rows", "  const masonry = (entries) => (\n", `  const rowsOf = (entries) => {
    const width = gridW - 2 * pad, shape = (e) => clampRatio(ratios[e.item.id]), all = entries.reduce((s, e) => s + shape(e), 0);
    const k = Math.max(1, Math.min(entries.length, Math.round(all * 265 / width))), rows = Array.from({ length: k }, () => []);
    let sum = 0; entries.forEach((e) => { rows[Math.min(k - 1, Math.floor((sum + shape(e) / 2) / all * k))].push(e); sum += shape(e); });
    let n = 0;
    return rows.filter((row) => row.length).map((row) => {
      const total = row.reduce((s, e) => s + shape(e), 0), height = Math.round(Math.min(400, (width - gap * (row.length - 1)) / total));
      return <div key={row[0].item.id} data-gallery-row style={{ display: "flex", gap }}>{row.map((e) => renderTile(e, n++, { height, width: 0, flex: \`\${shape(e)} 1 0\`, minWidth: 0 }))}</div>;
    });
  };
  const wide = (e, k, l) => phone && gridW > 0 && k === l.length - 1 && l.length % 2 ? ((h) => ({ height: h, gridColumn: "1 / -1", gridRowEnd: \`span \${Math.ceil((h + gap) / ROW)}\` }))(Math.round((gridW - 2 * pad) * .66)) : undefined;
  const masonry = (entries) => !phone && gridW > 0 ? <div style={{ display: "flex", flexDirection: "column", gap }}>{rowsOf(entries)}</div> : (
`],
  ["gallery: the last one on a phone", "{entries.map((e, n) => renderTile(e, n))}", "{entries.map((e, n, l) => renderTile(e, n, wide(e, n, l)))}"],
  // The picture fills its frame where that takes less than a fifth of it; a taller one stays whole, over its own soft copy.
  ["site visit: the picture fills its frame", 'className={playing ? "sv-ken" : undefined}\n', 'className={playing ? "sv-ken" : undefined}\n            onLoad={(e) => { const i = e.currentTarget, f = i.parentElement, r = (i.naturalWidth / i.naturalHeight) / (f.clientWidth / f.clientHeight); i.style.objectFit = r > .66 && r < 1.4 ? "cover" : "contain"; }}\n'],
  ["plan: all its buttons in sight", "const BAR = isCompact ? 0 : 260;", "const BAR = isCompact ? 0 : window.innerWidth < 1400 ? 146 : window.innerWidth < 1560 ? 190 : 260;"],
  ["projects: the stage in full", '{ key:"stage",       label:"Stage",       sort:"stage",       min:176 }', '{ key:"stage",       label:"Stage",       sort:"stage",       min:196 }'],
  ["projects: the priority in full", '{ key:"priority",    label:"Priority",    sort:"priority",    min:112 }', '{ key:"priority",    label:"Priority",    sort:"priority",    min:124 }'],
  ["projects: closer dots", /<StageDots T=\{T\} stage=\{p\.workflow_stage\} \/>/g, "<StageDots T={T} stage={p.workflow_stage} size={6} />"],
  ["stages: dots close together", '<span aria-hidden="true" style={{ display:"inline-flex", gap:3, flexShrink:0 }}>\n        {STAGE_ORDER.map', '<span aria-hidden="true" style={{ display:"inline-flex", gap:2, flexShrink:0 }}>\n        {STAGE_ORDER.map'],
  ["risks: one suggestion takes the row", 'gridTemplateColumns:"repeat(auto-fill, minmax(min(420px, 100%), 1fr))" }}>\n        {rows.map(s => {\n          const b = s.body || {};\n          const p = LEVEL', 'gridTemplateColumns:"repeat(auto-fit, minmax(min(420px, 100%), 1fr))" }}>\n        {rows.map(s => {\n          const b = s.body || {};\n          const p = LEVEL'],

  // ── the light behind the page follows the scrolling upwards (a twentieth of the way), so it has to reach below the window ──
  ["glow: reaches below the window", ".pmo-aurora   { position:fixed; inset:0;", ".pmo-aurora   { position:fixed; inset:0 0 -300px;"],
  ["glow: never further than that", ".pmo-aurora   { transform: translate3d(0, var(--scrolly, 0px), 0); }", ".pmo-aurora   { transform: translate3d(0, max(var(--scrolly, 0px), -290px), 0); }"],
  ["glow: the light above it as well", "translate3d(0, calc(var(--scrolly, 0px) * .45), 0); }", "translate3d(0, max(calc(var(--scrolly, 0px) * .45), -130px), 0); }"],
  // ── light: small print and small gold words, one shade stronger ──
  ["light: small print", 'dim:           "#54677D"', 'dim:           "#4C5F75"'],
  ["light: small gold words", 'const GOLD_INK = "#8A6217";', 'const GOLD_INK = "#7E5716";'],
  ["proposals: new, read at full strength", 'className={pulse && !strong ? "rev-dot" : ""}', 'className=""'],
  ["proposal: back to the list", 'cursor:"pointer", color:T.muted, padding:"2px 0", marginBottom:SP.md', 'cursor:"pointer", color:T.textSoft, padding:"2px 0", marginBottom:SP.md'],
  ["proposal: its read-only line", '...TYPE.caption, color:T.muted, display:"flex", alignItems:"center", gap:6,\n        marginBottom:SP.md, padding', '...TYPE.caption, color:T.textSoft, display:"flex", alignItems:"center", gap:6,\n        marginBottom:SP.md, padding'],
  ["switches: what is not chosen", ': (onDark ? "rgba(255,255,255,0.8)" : T.muted) }}>{label}</button>;', ': (onDark ? "rgba(255,255,255,0.8)" : T.textSoft) }}>{label}</button>;'],
  // The browser draws the calendar sign light on a dark page by itself; turned round once more it was dark on dark.
  ["date fields: their sign in the dark", 'light ? "none" : "invert(1)"', '"none"'],
  ["updates: the light of the pointer on the list", '"--near-light":`${BRAND.blue}14`,\n        width: vpD.isCompact ? "100%" : 280', '"--near-light": T.mode === "dark" ? `${BRAND.blue}14` : "rgba(255,255,255,.55)",\n        width: vpD.isCompact ? "100%" : 280'],
  ["report: its small green figures", 'teal:"#14907A"', 'teal:"#0E7360"'],
  ["updates: a quiet ground under the list", 'className="pmo-near pmo-in" style={{ position:"relative", "--near-light": T.mode', 'className="pmo-near pmo-in" style={{ position:"relative", ...(T.mode !== "dark" && !window.__PMO_THEME__ ? { background:"rgba(255,255,255,.62)" } : null), "--near-light": T.mode'],
  ["google list: a person switched off", 'opacity: r.active ? 1 : 0.6,\n        background: T.surface', 'opacity:1,\n        background: r.active ? T.surface : T.surfaceRaised'],
  ["google list: letters of a person", 'background: `${c}22`, color: c, boxShadow: `inset 0 0 0 1px ${c}55`, fontSize: 11.5', 'background: `${c}22`, color: T.textOf(c), boxShadow: `inset 0 0 0 1px ${c}55`, fontSize: 11.5'],
  ["timeline: its small sign", 'style={{ color:BRAND.blueBright, marginRight:4 }}>▤', 'style={{ color:T.textOf(BRAND.blueBright), marginRight:4 }}>▤'],
  ["tabs: the ones not open", 'fontWeight: on ? 700 : hot ? 600 : 500,\n                color: on ? T.text : hot ? T.text : T.muted', 'fontWeight: on ? 700 : hot ? 600 : 500,\n                color: on || hot ? T.text : T.textSoft'],
];
