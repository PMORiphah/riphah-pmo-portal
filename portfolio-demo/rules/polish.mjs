// Portfolio demo build rules: small improvements of the portal's look and wording that a design review of the finished demo asked for
// (29 December 2026). Everything here is about reading: a heading that was cut, a figure without its currency, a day counted wrongly.
export const POLISH_RULES = [
  // ── budget river: the little scale ("this much, to scale") is a round amount in the visitor's currency ──
  ["river: scale, round in every currency", "for (const amt of [100, 50, 25, 10, 5]) {", "for (const amt of __dmSteps()) {"],
  ["river: scale, its amount", "<b>${k.amt}M</b><br>to scale", "<b>${__dmB(k.amt, 0)}</b><br>to scale"],

  // ── projects list: headings whole, badges on the line of the project ID, so the names stand in one line under each other ──
  ["projects: room for the name", '{ key:"name",        label:"Project",     sort:"name",        min:270, grow:true }', '{ key:"name",        label:"Project",     sort:"name",        min:318, grow:true }'],
  ["projects: room for the heading", '{ key:"df",          label:"DF Rec",      sort:"df",          min:96,  num:true }', '{ key:"df",          label:"DF Rec",      sort:"df",          min:126, num:true }'],
  ["projects: badges beside the ID", 'borderRadius:R.sm }}>CF</span>\n              )}\n            </span>\n          )}\n          <span style={{ display:"flex", alignItems:"center", flexWrap:"wrap", columnGap:6, rowGap:3, minWidth:0 }}>',
    'borderRadius:R.sm }}>CF</span>\n              )}\n              {p.pcr && pcrPill()}\n              {seesPmo && <PendingPrBadge T={T} n={prs.projects[p.id]} />}\n            </span>\n          )}\n          <span style={{ display:"flex", alignItems:"center", flexWrap:"wrap", columnGap:6, rowGap:3, minWidth:0 }}>'],
  ["projects: not beside the name as well", '{p.pcr && pcrPill()}\n            {seesPmo && <PendingPrBadge T={T} n={prs.projects[p.id]} />}\n          </span>\n          </span>', '{!idLine && p.pcr && pcrPill()}\n            {!idLine && seesPmo && <PendingPrBadge T={T} n={prs.projects[p.id]} />}\n          </span>\n          </span>'],
  ["projects: that line may wrap", '<span style={{ display:"inline-flex", alignItems:"center", gap:6, minWidth:0, whiteSpace:"nowrap" }}>\n              <span style={{ ...TYPE.mono, fontSize:11, color: hovered', '<span style={{ display:"inline-flex", alignItems:"center", flexWrap:"wrap", gap:"3px 6px", minWidth:0, whiteSpace:"nowrap" }}>\n              <span style={{ ...TYPE.mono, fontSize:11, color: hovered'],
  ["projects: legend says it once", "{markCounts.pcr}</span> (project change request)</span>", '{markCounts.pcr}</span>{__dmTerm(" (project change request)", "")}</span>'],
  ["tables: the row's buttons are there before the pointer is", ".ds-act { opacity:.0;", ".ds-act { opacity:.42;"],

  // ── side menu: the demo's own bar takes 40 px of the window; the last entry stays whole ──
  ["menu: height that is left", "const winH = useWindowHeight(!isCompact);", "const winH = useWindowHeight(!isCompact) - 40;"],
  ["menu: rows on a low window", "const rowH = Math.max(26, Math.min(38,", "const rowH = Math.max(23, Math.min(38,"],

  // ── sites ──
  ["sites: where projects wait", "`Most projects wait at ${top[0]}: ${top[1]} · ${k.approved} approved`", '`Most projects wait ${top[0] === "PDD not submitted" ? "for their PDD" : `at ${top[0]}`}: ${top[1]} · ${k.approved} approved`'],

  // ── dashboard: this chart counts a project's whole budget from its start date, the one on Project Cashflows month by month;
  //    under one title their two gaps looked like a contradiction ──
  ["dashboard: title of the start date chart", 'color:T.text }}>Cumulative release against plan</div>', 'color:T.text }}>Release against project start dates</div>'],
  ["dashboard: what its gap means", "<PlannedActualChart T={T} data={data} height={vpB.isCompact ? 210 : 280}", '<PlannedActualChart T={T} data={data} gapName="Started, not yet released" height={vpB.isCompact ? 210 : 280}'],
  ["chart: name of the gap", "export function PlannedActualChart({ T, data: rawData, height = 300, fmt, isMobile }) {", 'export function PlannedActualChart({ T, data: rawData, height = 300, fmt, isMobile, gapName = "Behind plan" }) {'],
  ["chart: name of the gap, used", "name={`Behind plan${gapNow > 0", "name={`${gapName}${gapNow > 0"],

  // ── project, Timeline tab ──
  ["timeline tab: where the purchases are", '"Procurement steps (PR, PO) and execution milestones aren\'t recorded in the portal yet, so the journey ends at approval."', '"The journey ends at approval. The purchase requests are under Purchases, the work itself under Work plan."'],
  ["timeline tab: closed project", '"This project has been completed and handed over. Procurement steps (PR, PO) and execution milestones aren\'t recorded in the portal."', '"This project has been completed and handed over. Its purchase requests are under Purchases, the work itself under Work plan."'],

  // ── small words ──
  ["purchases: one day", '`${daysBetween(t.created_at, Date.now())} days so far`', '((n) => `${n} day${n === 1 ? "" : "s"} so far`)(daysBetween(t.created_at, Date.now()))'],
  ["past projects: the sheet's day", 'a.download = "Past_Projects_Template.xlsx";', 'a.download = `Past_Projects_${new Date().toISOString().slice(0, 10)}.xlsx`;'],

  // ── gallery ──
  ["gallery: photos are photos", '`${items.length} photo${items.length === 1 ? "" : "s"} and video${items.length === 1 ? "" : "s"} from ${heroFacts.projects}', '`${items.length} ${heroFacts.videos ? `photo${items.length === 1 ? "" : "s"} and video${items.length === 1 ? "" : "s"}` : `site photo${items.length === 1 ? "" : "s"}`} from ${heroFacts.projects}'],
  ["gallery: line under it", ': `${items.length} photo${items.length === 1 ? "" : "s"} and video${items.length===1?"":"s"} across the portfolio`}', ': "One wall for every site visit"}'],
  ["gallery: line with a filter", "? `${sortedItems.length} of ${items.length} photos and videos`", '? `${sortedItems.length} of ${items.length} ${heroFacts.videos ? "photos and videos" : "photos"}`'],
  ["gallery: page line", 'subtitle:"Site visit photos and videos from every project"', 'subtitle:"Photos from every site visit"'],
  ["gallery: the tags that matter", "max={phone ? 8 : 14} />", "max={8} />"],
  ["gallery: light on the lead picture", ': "linear-gradient(90deg, rgba(3,7,15,.88) 0%, rgba(3,7,15,.55) 38%, transparent 68%), linear-gradient(0deg, rgba(3,7,15,.55), transparent 45%)" }} />', ': "radial-gradient(82% 128% at 0% 100%, rgba(3,7,15,.9) 0%, rgba(3,7,15,.62) 34%, rgba(3,7,15,.2) 62%, transparent 78%)" }} />'],
  ["gallery: the lead picture drifts", ".gal-feature .gal-media { transition: transform 1.2s cubic-bezier(.2,.7,.2,1); }", "@keyframes galDrift { from { transform: scale(1.001) } to { transform: scale(1.045) } }\n@media (prefers-reduced-motion: no-preference) { .gal-feature .gal-media { animation: galDrift 18s ease-in-out infinite alternate; will-change: transform; } }\n.gal-feature .gal-media { transition: transform 1.2s cubic-bezier(.2,.7,.2,1); }"],

  // ── "yesterday" is a day of the calendar, not 24 hours ──
  ["days: gallery", 'const d = Math.floor(s / 86400);\n  return d === 1 ? "yesterday" : d < 30 ? `${d}d ago`', 'const d = __dmDays(iso);\n  return d === 1 ? "yesterday" : d < 30 ? `${d} days ago`'],
  ["days: lessons, benefits, risks", "const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);", "const d = __dmDays(iso);"],
  ["days: past projects", "const days = Math.floor((now - d) / 86400000);", "const days = __dmDays(iso);"],

  // ── totals beside stacked bars: the chart leaves out bars of length nought, so the n-th label is the n-th row that has a bar ──
  ["benefits: totals beside the right bar", "const d = byCampus[p.index] || {};", "const d = byCampus.filter((x) => x[c])[p.index] || {};"],
  ["benefits: totals above the right bar", "const d = byFy[p.index] || {};", "const d = byFy.filter((x) => x[c])[p.index] || {};"],
  ["goals: totals beside the right bar", "const r = byList[p.index]; if (!r || !(r.open + r.done)) return null;", "const r = byList.filter((x) => x.done)[p.index]; if (!r) return null;"],
  ["goals: totals of lists with nothing done yet", '<Bar dataKey="open" name="Open" stackId="s" fill={BRAND.blueBright} radius={[3, 0, 0, 3]} {...AL(150, 900)}>', '<Bar dataKey="open" name="Open" stackId="s" fill={BRAND.blueBright} radius={[3, 0, 0, 3]} {...AL(150, 900)}\n                    label={(p) => { const r = byList.filter((x) => x.open)[p.index]; if (!r || r.done) return null;\n                      return <text x={p.x + p.width + 6} y={p.y + p.height / 2 + 3.5} style={{ fontSize: 10.5, fontWeight: 700, fill: T.textSoft, fontFamily: TYPE.body.fontFamily, fontVariantNumeric: "tabular-nums" }}>{r.open} / {r.open}</text>; }}>'],

  // ── page heads: sentences in the headline face, figures in the figure face, on every page ──
  ["benefits: headline face", '<div style={{ ...TYPE.display, fontSize: compact ? 24 : 32, marginTop: 6, lineHeight: 1.15 }}>\n              <span data-tour="benefits-count">', '<div style={{ ...TYPE.display, fontFamily: brandSerif(), fontWeight: 600, fontSize: compact ? 24 : 32, marginTop: 6, lineHeight: 1.15 }}>\n              <span data-tour="benefits-count">'],
  ["benefits: headline face, import", 'import { ChartCard, yAxisWidth } from "./ds.jsx";\nimport { canEditPmo } from "./headView.js";\nimport { PAST_LABEL }', 'import { brandSerif } from "./brandSerif.js";\nimport { ChartCard, yAxisWidth } from "./ds.jsx";\nimport { canEditPmo } from "./headView.js";\nimport { PAST_LABEL }'],
  ["presentations: headline face, import", 'import { Input, useViewport } from "./ui.jsx";', 'import { brandSerif } from "./brandSerif.js";\nimport { Input, useViewport } from "./ui.jsx";'],
  ["presentations: headline face", '<div style={{ ...TYPE.display, fontSize: compact ? 24 : 34, marginTop: 6, lineHeight: 1.12 }}>PMO Presentations</div>', '<div style={{ ...TYPE.display, fontFamily: brandSerif(), fontWeight: 600, fontSize: compact ? 24 : 34, marginTop: 6, lineHeight: 1.12 }}>PMO Presentations</div>'],
  // The budget's label at the right end of the plan curve needs as much room as it is long ("Budget 2.12M" lost half its M).
  ["SCurve: room for the budget's label", "margin={{ top: 24, right: isMobile ? 8 : 70, left: 0, bottom: 0 }}", "margin={{ top: 24, right: isMobile ? 8 : 16 + 6 * `Budget ${fmt(bac)}`.length, left: 0, bottom: 0 }}"],
  ["Targets: title", 'title={`Set targets — ${fy === "__all__"', 'title={`Set targets · ${fy === "__all__"'],
];
