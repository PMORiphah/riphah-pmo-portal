// Portfolio demo build rules: what a fresh design director found on the last evening (29 December 2026). The style sheet that belongs to them
// is src/demoDesign2.js.
const ONE_ROW = 'gridTemplateColumns:"minmax(0,1fr) auto auto auto", alignItems:"center", columnGap: vp.width < 1200 ? 14 : 22';
const SERIF = `(__TH ? FONT.display : "'PMO Fraunces', Georgia, 'Times New Roman', serif")`;
const BODONI = `fontFamily: "'Bodoni Moda','Didot',serif", fontWeight: 600, letterSpacing: "0"`;

export const DESIGN2_RULES = [
  ["design2: its style sheet", 'import { FRAUNCES, brandSerif } from "./brandSerif.js";', 'import { FRAUNCES, brandSerif } from "./brandSerif.js";\nimport "../portfolio-demo/src/demoDesign2.js";'],

  // ── the sites' table: the filter row sits right under the headings, nothing shows between them ──
  ["design2: sites, filters under the headings", 'position:"sticky", top:36 - SP.lg, zIndex:2,', 'position:"sticky", top:35 - SP.lg, zIndex:2,'],

  // ── neighbours of it: the columns "Budget" and "Forecast" of Performance, "Organisation" of Projects ──
  ["design2: performance, room for its headings", "{[250,82,70,70,70,70,78,78,70,84,84,150].map", "{[222,82,86,70,70,70,74,74,102,84,84,138].map"],
  ["design2: projects, room for its heading", 'sort:"org",         min:104', 'sort:"org",         min:122'],

  // ── the dashboard's head on small laptops: one row, the two gauges side by side ──
  ["design2: head in one row", 'vp.width < 1360 ? { display:"grid", gridTemplateColumns:"minmax(0,1.3fr)', `vp.width >= 1100 && vp.width < 1360 ? { display:"grid", ${ONE_ROW} } : vp.width < 1360 ? { display:"grid", gridTemplateColumns:"minmax(0,1.3fr)`],
  ["design2: gauges beside each other", 'vp.width < 1360 ? { order:1, justifySelf: label === "SPI" ? "end" : "start" } : undefined', 'vp.width < 1100 ? { order:1, justifySelf:"start" } : undefined'],
  ["design2: gauges a little smaller", "replay={heroReplay} size={cpt ? 56 : 92}", "replay={heroReplay} size={cpt ? 56 : vp.width < 1360 ? (vp.width < 1200 ? 66 : 78) : 92}"],
  ["design2: their figures too", "...TYPE.metricXL, fontSize: cpt ? 21 : TYPE.metricXL.fontSize,", "...TYPE.metricXL, fontSize: cpt ? 21 : vp.width < 1360 ? (vp.width < 1200 ? 22 : 26) : TYPE.metricXL.fontSize,"],
  // Aqua draws its glass dividers itself: only while all four parts stand in one row.
  ["design2: Aqua, dividers of one row", "if (a.z < 1. || b.z < 1. || b.x < a.x) return 0.; vec4 r = slabR(); float x", "if (a.z < 1. || b.z < 1. || b.x < a.x || (u_pc.z > 0. && max(u_pc.y, u_pv.y) > min(u_pc.y + u_pc.w, u_pv.y + u_pv.w))) return 0.; vec4 r = slabR(); float x"],
  // Imperial's medallion: whole, a full quarter in its corner, or not there.
  ["design2: Imperial, room for a whole medallion", "gap = x1 - x0, fits = gap >= 84;", "gap = x1 - x0, fits = gap >= 112;"],
  ["design2: Imperial, no stump of the medallion", /S\.shp = \{ dx: hr\.width - 16, dy: hr\.height (?:-|\+ -) ?14, R, mode: 2 \};/, "S.shp = R < 78 ? null : { dx: hr.width - 16, dy: hr.height - 14, R, mode: 2 };"],

  // ── every project (Imperial): words over the two leaves wrap where the leaves are narrow ──
  ["design2: every project, narrow leaves", "const gut = ph ? 14 : 18, ins = ph ? 12 : 20, hd = ph ? 100 : 56, hp = ph ? 100 : 56,", `box.classList.remove("tg"); const wide = (e, g) => [...e.children].reduce((q, b) => q + b.offsetWidth + g, 40), tg = !ph && Math.max(450, wide(lhA, 12)) + Math.max(300, wide(lhP, 12), wide(st, 6)) + 18 > bw + 12; box.classList.toggle("tg", tg);
      const gut = ph ? 14 : 18, ins = ph ? 12 : 20, hd = ph ? 100 : tg ? 74 : 56, hp = ph ? 100 : tg ? 74 : 56,`],
  ["design2: every project, words in two lines", ".${K}-lh .sp b{display:block;", ".${K}.tg .${K}-lh button{flex:none}.${K}.tg .${K}-lh .sp{gap:14px;flex:none}.${K}.tg .${K}-lh .sp .s{white-space:normal;max-width:104px;margin-left:auto}.${K}.tg .${K}-lh>button .s{white-space:normal;max-width:180px}.${K}.tg .${K}-st{gap:2px;font-size:11.6px}.${K}.tg .${K}-st button{gap:4px;padding:0 2px!important;margin:0!important}\n.${K}-lh .sp b{display:block;"],

  ["design2: every project, the pages share the width", "minA = Math.max(450, row(lhA, 12)", "minA = Math.max(tg ? 424 : 450, row(lhA, 12)"],

  // ── the team's week: the figure is the sum of its bars, the same seven days for everything on the board ──
  ["design2: the seven days", "const DAY = 86400000;\n", 'const DAY = 86400000;\n// The first of the seven days the bars show (the office\'s midnight), so a figure does not change with the hour of the visit.\nconst weekStart = () => Date.parse(new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10) + "T00:00:00+05:00") - 6 * DAY;\n'],
  ["design2: done in the seven days", /new Date\(t\.(done_at|created_at)\) >= Date\.now\(\) (?:-|\+ -) ?7 \* DAY/g, "new Date(t.$1) >= weekStart()"],
  ["design2: the same in the figures on top", /const weekAgo = Date\.now\(\) (?:-|\+ -) ?7 \* DAY;/, "const weekAgo = weekStart();"],
  ["design2: team pulse, its title", '<div style={{ ...TYPE.h3, fontSize: 16 }}>Team pulse</div>', '<div style={{ ...TYPE.h3, fontFamily: brandSerif(), fontSize: 17 }}>Team pulse</div>'],
  ["design2: team this week, its title", '<div style={{ ...TYPE.h3, fontSize: 15.5 }}>Team this week</div>', '<div style={{ ...TYPE.h3, fontFamily: brandSerif(), fontSize: 17 }}>Team this week</div>'],
  ["design2: roles on the strip, in Aqua on white", 'color: __dmLit(x.m.color), fontWeight: 700, marginTop: 1', 'color: document.documentElement.dataset.look === "meridian" ? T.textOf(x.m.color) : __dmLit(x.m.color), fontWeight: 700, marginTop: 1'],
  ["design2: today, in light gold", 'fontSize: 8.5, color: i === 6 ? BRAND.gold : "rgba(255,255,255,0.55)", letterSpacing: 0.4', 'fontSize: 9, color: i === 6 ? "#FFD58B" : "rgba(255,255,255,0.72)", letterSpacing: 0.4'],

  ["design2: this week, words over the list", 'fontSize: 9, color: "rgba(255,255,255,0.55)", margin: "0 8px 6px"', 'fontSize: 9, color: "rgba(255,255,255,0.76)", margin: "0 8px 6px"'],
  ["design2: team pulse, words under the figures", 'fontSize: 7.5, color: "rgba(255,255,255,0.55)"', 'fontSize: 8, color: "rgba(255,255,255,0.72)"'],

  ["design2: this week, late in a lighter pink", 'color: "#FF9AAE", fontSize: 9.5, fontWeight: 800', 'color: "#FFD3DB", fontSize: 10, fontWeight: 800'],
  ["design2: this week, late on top", 'teamLate ? "#FF9AAE" : "rgba(255,255,255,0.6)", "Open tasks past', 'teamLate ? "#FFB9C6" : "rgba(255,255,255,0.72)", "Open tasks past'],

  // ── one heading font per look ──
  ["design2: headings of cards", "h2:        { fontFamily:FONT.display, fontSize:16,", `h2:        { fontFamily:${SERIF}, fontSize:16.5,`],
  ["design2: Prestige, headings in Bodoni", 'h1: { fontWeight: 600, letterSpacing: "-0.015em" }, h2: { fontWeight: 600, letterSpacing: "-0.012em" },\n      h3: { fontWeight: 600 },\n      metricXL: { ...METRIC }', `h1: { ${BODONI} }, h2: { ${BODONI}, fontSize: 18 },\n      h3: { fontWeight: 600 },\n      metricXL: { ...METRIC }`],

  // ── the team's cards: name and what the person does stand together ──
  ["design2: team, text under the name", 'marginTop:"auto", paddingTop:2,\n          transition:`color ${MOTION.base}` }}>{desc}</div>', 'marginTop:0, paddingTop:2,\n          transition:`color ${MOTION.base}` }}>{desc}</div>'],
];
