// What the portal keeps under one SAP ID, one band per part of the portal. A band is there only when it holds something and
// this person may read it. "Still to release" is never said of a past project (PMO rule).
import { useState } from "react";
import { Award, Banknote, Boxes, ChevronRight, ClipboardCheck, FolderKanban, History, Hourglass, LayoutGrid, Layers, RefreshCw } from "lucide-react";
import { BRAND, DATA, FONT, R, SP, STAGE_META, STEP } from "../theme";
import { Meter, SectionHead, hueText } from "../ds.jsx";
import { Button, Skeleton } from "../ui.jsx";
import { PctRing, askedAgo } from "../PastStatus.jsx";
import { PORTAL_YEAR, full, pct } from "./data.js";
import { ROSE } from "./look.js";
import { day } from "./records.js";

const PAST = { open: ["Open", DATA.danger], closing: ["Closing", DATA.warning], closed: ["Closed", DATA.positive] };
const KIND = { revenue: ["Revenue", BRAND.gold], student_experience: ["Student experience", DATA.violet], patient_experience: ["Patient experience", ROSE] };
const GOT = [["delivered", "Delivered", DATA.positive], ["partly", "Partly delivered", DATA.warning], ["not_delivered", "Not delivered yet", BRAND.blueBright]];
const many = (n, one, more = one + "s") => `${n.toLocaleString("en")} ${n === 1 ? one : more}`;
const small = (T) => ({ font: `500 12.5px/1.5 ${FONT.body}`, color: T.muted });

const Chip = ({ T, color, children }) => <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: R.pill, font: `600 12.5px/1.4 ${FONT.body}`, color: hueText(T, color), background: `${color}1F`, border: `1px solid ${color}4D` }}>{children}</span>;
const Fact = ({ T, k, children }) => <div style={{ minWidth: 0 }}><div style={small(T)}>{k}</div><div style={{ font: `600 15px/1.45 ${FONT.body}`, color: T.text, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>{children}</div></div>;
const Facts = ({ children }) => <div style={{ display: "flex", flexWrap: "wrap", gap: `${SP.md}px 34px`, alignItems: "flex-start" }}>{children}</div>;
const Said = ({ T, color, head, text }) => <blockquote style={{ margin: 0, padding: "1px 0 1px 14px", borderLeft: `3px solid ${color}`, minWidth: 0 }}>
  <div style={{ font: `500 14px/1.55 ${FONT.body}`, color: T.text, display: "-webkit-box", WebkitLineClamp: 4, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere", whiteSpace: "pre-line" }}>{text}</div>
  <div style={{ ...small(T), marginTop: 2 }}>{head}</div>
</blockquote>;
const Ring = ({ T, pct, color }) => <span style={{ position: "relative", display: "inline-flex", flexShrink: 0 }}><PctRing T={T} pct={pct} size={54} stroke={5} color={color} /><b style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", font: `700 14px/1 ${FONT.body}`, color: T.text, fontVariantNumeric: "tabular-nums" }}>{Math.round(pct)}%</b></span>;
const Tasks = ({ T, roll }) => <Fact T={T} k="Work breakdown">{many(roll.task_count, "task")}{roll.weighted_pct != null && <>, {Math.round(roll.weighted_pct)}% done</>}</Fact>;

/** Something did not arrive: said where it would have stood. */
export const Missing = ({ T, onAgain }) => <div role="status" data-all-missing="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: `${SP.sm}px ${SP.md}px`, padding: `${SP.md}px 0`, font: `500 14px/1.5 ${FONT.body}`, color: T.textSoft || T.text }}>Could not be loaded.<Button T={T} variant="ghost" size="sm" icon={RefreshCw} onClick={onAgain}>Try again</Button></div>;

function Band({ T, compact, record, icon: Icon, color, title, note, ring, action, onAction, children }) {
  return (
    <div data-all-record={record} className="pmo-fade" style={{ display: "grid", gridTemplateColumns: compact ? "1fr" : "236px minmax(0, 1fr)", gap: compact ? SP.md : SP.xl, padding: compact ? SP.lg : `${SP.lg + 2}px ${SP.xl}px`, borderTop: `1px solid ${T.border}` }}>
      <div style={{ display: "flex", gap: SP.md, alignItems: "flex-start", minWidth: 0 }}>
        <span aria-hidden="true" style={{ width: 36, height: 36, borderRadius: R.md, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: `${color}22`, boxShadow: `inset 0 0 0 1px ${color}40` }}><Icon size={17} color={hueText(T, color)} /></span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ font: `600 15px/1.35 ${FONT.body}`, color: T.text }}>{title}</div>
          {note && <div style={small(T)}>{note}</div>}
          {action && !compact && <Button T={T} variant="accent" tone={T.mode === "dark" ? T.blueBright : T.blue} size="sm" iconRight={ChevronRight} onClick={onAction} style={{ marginTop: 10 }}>{action}</Button>}
        </div>
        {compact && ring}
      </div>
      <div style={{ minWidth: 0, display: "flex", gap: SP.lg, alignItems: "flex-start" }}>{!compact && ring}<div style={{ minWidth: 0, flex: 1, display: "flex", flexDirection: "column", gap: SP.md }}>{children}</div></div>
      {action && compact && <Button T={T} variant="accent" tone={T.mode === "dark" ? T.blueBright : T.blue} full iconRight={ChevronRight} onClick={onAction} style={{ minHeight: 42 }}>{action}</Button>}
    </div>
  );
}

/** A few lines of something in two columns, each with a bar on the scale of the largest. */
function Lines({ T, compact, list }) {
  const max = Math.max(1, ...list.map((l) => l.v));
  return <div style={{ display: "grid", gridTemplateColumns: compact ? "minmax(0, 1fr)" : "repeat(2, minmax(0, 1fr))", gap: "0 34px" }}>{list.map((l, i) => (
    <div key={l.id} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: `1px ${SP.lg}px`, padding: "7px 0", borderTop: `1px solid ${T.border}` }}>
      <div title={l.name} style={{ font: `500 13.5px/1.4 ${FONT.body}`, color: T.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.name}</div>
      <div style={{ font: `600 13.5px/1.4 ${FONT.body}`, color: T.text, fontVariantNumeric: "tabular-nums", textAlign: "right" }}>{full(l.v)}</div>
      <div style={{ ...small(T), fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.note}</div>
      <div style={{ width: 92, alignSelf: "center", justifySelf: "end" }}><Meter T={T} parts={[{ v: l.v / max, c: l.c }]} height={5} delay={i * 60} /></div>
    </div>))}</div>;
}

export default function ProjectRecords({ T, compact, row, data, onAgain, onOpenProject, onOpenPast }) {
  const [all, setAll] = useState(false), B = { T, compact }, p = row.project, q = row.past, d = data || {}, st = d.stock, t = d.talk, sum = d.past, bands = [];

  if (p) { const s = STAGE_META[p.workflow_stage], pct = Number(p.pct_complete) || 0;
    bands.push(<Band key="p" {...B} record="project" icon={FolderKanban} color={BRAND.blueBright} title={`${PORTAL_YEAR} project`} note={p.portfolio === "investment" ? "Investment" : null} ring={<Ring T={T} pct={pct} color={pct >= 100 ? DATA.positive : BRAND.blueBright} />} action="Open project page" onAction={() => onOpenProject(p.id)}>
      <Facts>
        <Fact T={T} k="Stage"><span style={{ color: s ? hueText(T, s.color) : T.text }}>{s?.label || p.workflow_stage || "Not set"}</span></Fact>
        <Fact T={T} k="Approved budget">{Number(p.bac) > 0 ? `PKR ${full(p.bac)}` : "Not approved yet"}</Fact>
        {d.managers?.length > 0 && <Fact T={T} k={d.managers.length > 1 ? "Project managers" : "Project manager"}>{d.managers.join(", ")}</Fact>}
        {(d.docs > 0 || d.photos > 0) && <Fact T={T} k="On file">{[d.docs > 0 && many(d.docs, "document"), d.photos > 0 && many(d.photos, "site photo")].filter(Boolean).join(", ")}</Fact>}
        {d.tasks && <Tasks T={T} roll={d.tasks} />}
      </Facts>
    </Band>); }

  if (q) { const [word, color] = PAST[q.status] || PAST.open, pct = t?.pct;
    bands.push(<Band key="q" {...B} record="followups" icon={History} color={DATA.violet} title="Follow-ups" note={q.fiscal_year ? (/^FY/i.test(q.fiscal_year) ? q.fiscal_year : `FY ${q.fiscal_year}`) : null} ring={pct != null && <Ring T={T} pct={pct} />} action="Open follow-ups" onAction={() => onOpenPast(q.id)}>
      <Facts>
        <Fact T={T} k="Status"><span style={{ color: hueText(T, color) }}>{word}</span></Fact>
        {sum?.pm_name && <Fact T={T} k="Project manager">{sum.pm_name}</Fact>}
        {t?.posts > 0 && <Fact T={T} k="Conversation">{many(t.posts, "message")}</Fact>}
        {d.pastTasks && <Tasks T={T} roll={d.pastTasks} />}
        {t?.waiting && <span style={{ alignSelf: "center" }}><Chip T={T} color={DATA.warning}><Hourglass size={12} />Status asked {askedAgo(t.waiting)}, no answer yet</Chip></span>}
      </Facts>
      {t?.status && <Said T={T} color={pct >= 100 ? DATA.positive : BRAND.blueBright} text={t.status.text} head={["Latest status", t.status.by, day(t.status.at)].filter(Boolean).join(" · ")} />}
      {t?.message && <Said T={T} color={T.borderStrong} text={t.message.text} head={["Latest message", t.message.by, day(t.message.at)].filter(Boolean).join(" · ")} />}
    </Band>); }

  if (st) bands.push(<Band key="i" {...B} record="inventory" icon={Boxes} color={DATA.cyan} title="Inventory" note={many(st.count, "purchase order line")}>
    <Facts>
      <Fact T={T} k="Value">{st.value > 0 ? `PKR ${full(st.value)}` : "None in PKR"}</Fact>
      {st.value > 0 && <Fact T={T} k="Delivered">{pct(st.of.delivered.value, st.value)} of the value</Fact>}
      {st.suppliers > 0 && <Fact T={T} k={st.suppliers > 1 ? "Suppliers" : "Supplier"}>{st.suppliers > 1 ? st.suppliers : st.topSupplier}</Fact>}
      {st.other.map((o) => <Fact key={o.currency} T={T} k={`Also in ${o.currency}`}>{o.currency} {full(o.total)}</Fact>)}
    </Facts>
    {st.value > 0 && <div><Meter T={T} height={9} parts={GOT.map(([k, , c]) => ({ v: st.of[k].value / st.value, c }))} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 18px", marginTop: 7, ...small(T) }}>{GOT.filter(([k]) => st.of[k].count > 0).map(([k, w, c]) => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 7 }}><i aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 3, background: c }} />{w} <b style={{ color: T.text, fontVariantNumeric: "tabular-nums" }}>{full(st.of[k].value)}</b></span>)}</div></div>}
    {st.top.length > 1 && <div><div style={{ ...small(T), marginBottom: 5 }}>Largest items</div><Lines {...B} list={st.top.map((l) => ({ id: l.id, name: l.description || "No description", note: l.supplier_name || "", v: Number(l.total) || 0, c: (GOT.find(([k]) => k === l.delivery_status) || GOT[2])[2] }))} /></div>}
  </Band>);

  if (d.payments?.length) { const net = d.payments.reduce((s, x) => s + (Number(x.net) || 0), 0), few = all ? d.payments : d.payments.slice(0, 4);
    bands.push(<Band key="m" {...B} record="payments" icon={Banknote} color={STEP.paid} title="Payments made" note={`${many(d.payments.length, "payment")}, net of tax`}>
      <Facts><Fact T={T} k="Paid in all">PKR {full(net)}</Fact></Facts>
      <Lines {...B} list={few.map((x) => ({ id: x.id, name: x.payee || "Payee not named", note: [day(x.paid_on), x.particulars].filter(Boolean).join(" · "), v: Number(x.net) || 0, c: STEP.paid }))} />
      {d.payments.length > 4 && <div><Button T={T} variant="ghost" size="sm" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${d.payments.length}`}</Button></div>}
    </Band>); }

  if (row.carry.length) bands.push(<Band key="c" {...B} record="carry" icon={Layers} color={BRAND.gold} title="Carry forward" note="From earlier years, pending with Finance">
    <Facts>{row.carry.map((c, i) => [<Fact key={`a${i}`} T={T} k="Pending payments">PKR {full(c.amount)}</Fact>, c.status && <Fact key={`s${i}`} T={T} k="Status">{c.status}</Fact>])}</Facts>
  </Band>);

  if (row.benefits.length) bands.push(<Band key="b" {...B} record="benefits" icon={Award} color={(KIND[row.benefits[0].category] || KIND.revenue)[1]} title="Benefits Realization" note="The benefit it is meant to bring">
    {row.benefits.map((b, i) => { const [word, c] = KIND[b.category] || [b.category, DATA.info]; return <div key={i} style={{ display: "flex", flexDirection: "column", gap: SP.sm }}>
      <Facts><span style={{ alignSelf: "center" }}><Chip T={T} color={c}>{word}</Chip></span>{Number(b.budget) > 0 && <Fact T={T} k="Budget">PKR {full(b.budget)}</Fact>}{Number(b.revenue) > 0 && <Fact T={T} k={b.revenue_as_of ? `Revenue up to ${day(b.revenue_as_of)}` : "Revenue"}>PKR {full(b.revenue)}</Fact>}</Facts>
      {b.description && <div style={{ font: `400 14px/1.6 ${FONT.body}`, color: T.textSoft || T.text, maxWidth: 760, overflowWrap: "anywhere" }}>{b.description}</div>}
    </div>; })}
  </Band>);

  if (d.pdds?.length) bands.push(<Band key="d" {...B} record="pdd" icon={ClipboardCheck} color={DATA.info} title={d.pdds.length > 1 ? "PDDs" : "PDD"} note="From the E-PDD portal">
    {d.pdds.map((x) => <Facts key={x.id}><Fact T={T} k={x.pdd_number || "PDD"}>{x.project_name}</Fact><Fact T={T} k="Status on E-PDD">{x.epdd_status || "Not known"}</Fact>{Number(x.grand_total) > 0 && <Fact T={T} k="Total">{x.currency || "PKR"} {full(x.grand_total)}</Fact>}{x.received_at && <Fact T={T} k="Received">{day(x.received_at)}</Fact>}</Facts>)}
  </Band>);

  return (
    <section data-all-records="" aria-label="In the portal">
      <SectionHead T={T} icon={LayoutGrid} title="In the portal" insight={bands.length ? `What the PMO portal keeps under ${row.id}` : null} />
      {bands.length ? <div style={{ borderRadius: R.xl, overflow: "hidden", border: `1px solid ${T.border}`, borderTop: 0, background: T.surface, boxShadow: T.shadow }}>{bands}</div>
        : data?.failed.portal ? null : data ? <div data-all-none="" style={{ font: `400 14px/1.6 ${FONT.body}`, color: T.muted, padding: `${SP.xs}px 0 ${SP.md}px` }}>The portal keeps nothing else under this ID. Its figures come from SAP alone.</div>
        : <Skeleton T={T} h={72} radius={R.lg} />}
      {data?.failed.portal && <Missing T={T} onAgain={onAgain} />}
    </section>
  );
}
