// Question intents and code-computed blocks for the `ai` ask action (sweep of 60 senior-management questions,
// 22 Dec 2026). Pure: no Deno APIs, no network, so it runs in Node for the offline checks.
// Why: the sweep found the assistant answering "the material does not contain…" for risks, PDDs on PMO Review,
// past projects, lessons, "what changed this week" and SAP purchase orders, because none of those rows were ever
// put in the material; and generic words ("campus", "procurement") picked the wrong project.
// Every count and total below is computed here; the model only narrates.
import { hits, words } from "./pure.ts";
import { fig } from "./facts.ts";

type Row = Record<string, any>;

// ---------- intents ----------
export const RISK_RX = /\b(risks?|risky|threats?|critical|severity|mitigation|worr(y|ied|ies)|concerns?)\b/i;
export const PDD_RX = /\b(e-?pdds?|pdds?|pmo review|pdd-\d{4}-\d+)\b/i;
export const PDD_NO_RX = /\bpdd-\d{4}-\d+\b/gi;
export const PAST_RX = /\b(past projects?|previous (fiscal )?years?|earlier years?|last (fiscal )?year|fy ?(20)?2[2-6]|fy ?(20)?2[2-6]-2[3-7]|carried forward|carry forward|on hold|no progress|still open|why (is|are) .* open|status (request|update)s?)\b/i;
export const PAY_RX = /\b(paid|pay(ment)?s?|payees?|vendors?|contractors?|suppliers?)\b/i;
export const CHANGE_RX = /\b(what('?s| has| have)?\s+(changed|new|happened)|changes?\s+(this|last)\s+week|this week|last (few |couple of |seven |7 )?(days|week)|past (few )?(days|week)|recent (changes|activity|updates)|since (monday|last week)|happened (in|on) the portal)\b/i;
export const INV_RX = /\b(sap|purchase orders?|p\.?o\.?s|me2j|inventory|suppliers?|vendors?|ordered|still to (be )?deliver(ed)?|open (po|order)s?)\b/i;
export const LESSON_RX = /\b(lessons?( learn(ed|t))?|learn(ed|t))\b/i;
export const VAGUE_RX = /\b(how are we doing|anything urgent|urgent|worry|attention|overall|where do we stand|summary for|chancellor|big picture|headlines?)\b/i;

/** Which extra blocks a question needs. */
export function intentsOf(q: string) {
  const vague = VAGUE_RX.test(q);
  return {
    risk: RISK_RX.test(q) || vague,
    pdd: PDD_RX.test(q),
    past: PAST_RX.test(q),
    pay: PAY_RX.test(q),
    change: CHANGE_RX.test(q),
    inv: INV_RX.test(q) && !/\bdeliverables?\b/i.test(q),
    lesson: LESSON_RX.test(q),
    vague,
  };
}

// ---------- project matching ----------
// Words that never pick a project on their own: they name a kind of question, not a project.
const MATCH_STOP = new Set(("pdd pdds pcr pcrs document documents doc docs say says said quotation quotations quote risk risks " +
  "payment payments paid payee status progress stand stands doing summary summarise summarize about brief ai " +
  "approved released release budget dates date finish end start due late overdue changed change week " +
  "lesson lessons learned photos photo pictures picture site visit visits recent latest compare versus vs " +
  "sap ordered order orders po pos supplier suppliers vendor vendors who what has had much made come came shown " +
  "there which tell give show anything everything one two three").split(" "));
// Words common to many project names: they count, but less than a distinctive word, and never alone.
const GENERIC = new Set(("campus campuses phase ph new procurement proc upgradation upgrad upgrade renovation renov facilities " +
  "facility equipment equip lab labs office offices construction const establishment estb development devolopment purchase " +
  "replacement system systems sites hospital hosp items work works block fund room rooms building centre center " +
  "department dept pmdc riphah university").split(" "));

/** Projects a question names: distinctive words weigh 2, generic words 1, a project code 10; weak matches are dropped. */
export function matchProjects(list: Row[], q: string, max = 5): Row[] {
  const ws = words(q, 12).filter((w) => !MATCH_STOP.has(w));
  const codes = (q.match(/\b[A-Za-z]{2}\.\d{6}-\d{2}\b/g) ?? []).map((x) => x.toUpperCase());
  const strong = ws.filter((w) => !GENERIC.has(w)), weak = ws.filter((w) => GENERIC.has(w));
  const scored = list.map((p) => {
    let s = codes.includes(String(p.code || "").toUpperCase()) ? 10 : 0;
    const nm = ` ${String(p.name ?? "").toLowerCase()} `;
    const sh = strong.filter((w) => new RegExp(`[^a-z0-9]${w.replace(/[^a-z0-9]/g, (ch) => "\\" + ch)}${w.length >= 4 ? "" : "[^a-z0-9]"}`).test(nm)).length;
    s += sh * 2 + hits(p.name, weak) + (hits(p.campus, strong) ? 0.5 : 0) +
      (strong.some((w) => String(p.code || "").toLowerCase().includes(w) && w.length >= 4) ? 3 : 0);
    return { p, s, sh };
  }).filter((x) => x.s >= 2 && (x.sh > 0 || x.s >= 10 || weak.length >= 2 && x.s >= 2 && strong.length === 0));
  if (!scored.length) return [];
  scored.sort((a, b) => b.s - a.s);
  const best = scored[0].s;
  return scored.filter((x) => x.s >= Math.max(2, best * 0.6)).slice(0, max).map((x) => x.p);
}

// ---------- photos: newest first, at most `per` from one project so one busy project does not hide the rest ----------
export function capPerProject<T extends Row>(rows: T[], per: number, total: number): T[] {
  const n = new Map<string, number>(); const out: T[] = [];
  for (const r of rows) {
    const k = String(r.project_id); const c = n.get(k) ?? 0;
    if (c >= per) continue;
    n.set(k, c + 1); out.push(r);
    if (out.length >= total) break;
  }
  return out;
}

const clipS = (s: unknown, n: number) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
const num = (v: unknown) => { const n = Number(v); return isFinite(n) ? n : 0; };
const lbl = (p: Row) => `${p.code && p.code !== "-" ? String(p.code).trim() + " " : ""}${String(p.name ?? p.project_name ?? "").trim()}`;

// ---------- risks ----------
export function riskBlock(rows: Row[], scoped: boolean): string {
  const sev = ["critical", "high", "medium", "low"];
  const count = (s: string) => rows.filter((r) => String(r.severity ?? "").toLowerCase() === s).length;
  const open = rows.filter((r) => !/closed/i.test(String(r.status ?? "")));
  const by = new Map<string, number>();
  for (const r of rows) by.set(lbl({ code: r.project_code, name: r.project_name }), (by.get(lbl({ code: r.project_code, name: r.project_name })) ?? 0) + 1);
  const lines = [...rows].sort((a, b) => sev.indexOf(String(a.severity)) - sev.indexOf(String(b.severity)))
    .map((r) => `- ${lbl({ code: r.project_code, name: r.project_name })} (${r.project_campus ?? ""}) | ${r.severity ?? ""} | ${clipS(r.title, 90)} | category ${r.category ?? ""} | probability ${r.probability ?? ""}, impact ${r.impact ?? ""} | status ${r.status ?? ""} | owner ${clipS(r.owner, 40)} | mitigation: ${clipS(r.mitigation_plan, 140)}`);
  return `<risk_register note="${scoped ? "every risk on the projects named" : "every risk on the register the reader may see"}; counts computed in code; authoritative">\n` +
    `Risks: ${rows.length} (critical ${count("critical")}, high ${count("high")}, medium ${count("medium")}, low ${count("low")}); not closed ${open.length}.\n` +
    (scoped ? "" : `Projects with the most risks: ${[...by].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k}: ${v}`).join("; ")}\n`) +
    `${lines.join("\n")}\n</risk_register>`;
}

// ---------- PDDs on the E-PDD portal (PMO Review) ----------
export function pddBlock(rows: Row[]): string {
  const live = rows.filter((r) => r.queue !== "removed");
  const waiting = live.filter((r) => r.queue === "manage");
  const byStatus = new Map<string, number>();
  for (const r of live) byStatus.set(String(r.epdd_status ?? "unknown"), (byStatus.get(String(r.epdd_status ?? "unknown")) ?? 0) + 1);
  const line = (r: Row) => `- ${r.pdd_number} | ${clipS(r.project_name, 80)} | ${r.campus ?? ""} | E-PDD status ${r.epdd_status ?? ""} | ${r.queue === "manage" ? "WAITING ON PMO (Manage PMO Form)" : "not waiting on PMO"} | ${r.project_type ?? ""} | grand total ${r.grand_total != null ? fig(r.grand_total) : "-"} ${r.currency ?? ""} | received ${String(r.received_at ?? "").slice(0, 10)}${r.linked_project_id ? " | linked to a plan project" : ""}`;
  const recent = [...live].sort((a, b) => String(b.received_at ?? "").localeCompare(String(a.received_at ?? ""))).slice(0, 30);
  return `<pdd_review note="PDDs read from the E-PDD portal for PMO Review; counts computed in code; authoritative. 'Waiting on PMO review' = queue Manage PMO Form only. E-PDD statuses (Head PMO Approved, All Approved, Not Approved…) are the E-PDD portal's own; they are not portal project stages. A PDD is approved on E-PDD once the Head PMO has approved it (older ones: the PMO); only then does SAP's cycle begin: DF, ED and MT review, then approved.">\n` +
    `PDDs on record: ${live.length}. Waiting on PMO review now: ${waiting.length}${waiting.length ? `: ${waiting.map((r) => `${r.pdd_number} ${clipS(r.project_name, 60)}`).join("; ")}` : " (none)"}.\n` +
    `Approved on E-PDD (Head PMO Approved, PMO Approved or All Approved): ${live.filter((r) => /^(?:(?:head )?pmo|all) approved$/i.test(String(r.epdd_status ?? "").trim())).length}\n` +
    `By E-PDD status: ${[...byStatus].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join("; ")}\n` +
    `Not Approved on E-PDD: ${byStatus.get("Not Approved") ?? 0}: ${live.filter((r) => r.epdd_status === "Not Approved").map((r) => `${r.pdd_number} ${clipS(r.project_name, 50)}`).join("; ") || "none"}\n` +
    `Most recently received (newest first):\n${recent.map(line).join("\n")}\n</pdd_review>`;
}
/** One named PDD with its form fields (no HR data: the caller sanitises) and the AI readings of its files. */
export function pddDetail(p: Row, form: string, reads: Row[]): string {
  return `<pdd ref_no="${p.pdd_number}">\n${clipS(p.project_name, 120)} | ${p.campus ?? ""} | E-PDD status ${p.epdd_status ?? ""} | ${p.queue === "manage" ? "waiting on PMO review" : "not waiting on PMO"} | ${p.project_type ?? ""} | grand total ${p.grand_total != null ? fig(p.grand_total) : "-"} ${p.currency ?? ""} | planned ${p.start_date ?? "-"} to ${p.finish_date ?? "-"} | received ${String(p.received_at ?? "").slice(0, 10)}\n` +
    `Form: ${form}\n` +
    reads.map((r) => `File reading (${r.doc_type ?? r.category ?? ""}${r.confirmed ? "" : ", AI reading, not checked"}): ${clipS(r.title, 100)}. ${clipS(r.summary, 500)} Facts: ${(r.facts ?? []).slice(0, 10).map((f: Row) => `${f.label}: ${f.value}`).join("; ")}`).join("\n") +
    `\n</pdd>`;
}

// ---------- past projects (earlier fiscal years) ----------
export function pastBlock(rows: Row[], latest: Map<string, Row>): string {
  const open = rows.filter((r) => r.status !== "closed");
  const t = (xs: Row[]) => `approved ${fig(xs.reduce((a, r) => a + num(r.approved_amount), 0))} | released ${fig(xs.reduce((a, r) => a + num(r.released_amount), 0))}`;
  const by = (s: string) => rows.filter((r) => r.status === s);
  const noProg = open.filter((r) => /no progress/i.test(String(r.reason_open ?? "")));
  const onHold = open.filter((r) => /on hold/i.test(String(r.reason_open ?? "")));
  const line = (r: Row) => {
    const u = latest.get(r.id);
    return `- ${lbl(r)} | ${r.campus ?? ""} | FY ${r.fiscal_year ?? ""} | status ${r.status ?? ""} | why still open: ${clipS(r.reason_open, 160) || "-"} | approved ${fig(r.approved_amount)} | released ${fig(r.released_amount)} | budget released on ${r.budget_release_date ?? "-"} | last follow-up ${String(r.last_followed_up ?? "-").slice(0, 10)}` +
      (u ? ` | latest status ${String(u.created_at).slice(0, 10)} by ${u.author_name}: ${u.pct_complete != null ? u.pct_complete + "% · " : ""}${clipS(u.justification || u.body, 160)}` : "") +
      (r.notes ? ` | notes: ${clipS(r.notes, 120)}` : "");
  };
  return `<past_projects note="projects of earlier fiscal years (Open Past Projects page); counts and totals computed in code; authoritative">\n` +
    `All past projects: ${rows.length} | ${t(rows)}\nStill open: ${open.length} | ${t(open)}\nOpen (status open): ${by("open").length}; closing: ${by("closing").length}; closed: ${by("closed").length}\n` +
    `No progress: ${noProg.length}: ${noProg.map(lbl).join(" | ") || "none"}\nOn hold: ${onHold.length}: ${onHold.map(lbl).join(" | ") || "none"}\n` +
    `Open past projects, oldest budget release first:\n${[...open].sort((a, b) => String(a.budget_release_date ?? "9").localeCompare(String(b.budget_release_date ?? "9"))).map(line).join("\n")}\n</past_projects>`;
}

// ---------- what changed recently ----------
export function changeBlock(acts: Row[], posts: Row[], projName: Map<string, string>, since: string): string {
  const kinds = new Map<string, number>();
  for (const a of acts) kinds.set(String(a.entity_type), (kinds.get(String(a.entity_type)) ?? 0) + 1);
  return `<recent_changes since="${since}" note="Activity Log entries and Updates posts since that date, newest first; counts computed in code">\n` +
    `Activity Log entries: ${acts.length}${acts.length ? ` (${[...kinds].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ")})` : ""}. Updates posts: ${posts.length}.\n` +
    acts.slice(0, 60).map((a) => `- ${String(a.created_at).slice(0, 16).replace("T", " ")} | ${clipS(a.actor_name, 40)} | ${a.action} ${a.entity_type} | ${clipS(a.summary, 160)}`).join("\n") +
    (posts.length ? `\nUpdates posts:\n${posts.slice(0, 20).map((c) => `- ${String(c.created_at).slice(0, 10)} | ${clipS(projName.get(c.project_id) ?? "", 70)} | ${c.author_name} (${c.author_role}${c.kind && c.kind !== "comment" ? ", " + c.kind : ""}): ${clipS(c.body, 220)}`).join("\n")}` : "") +
    `\n</recent_changes>`;
}

// ---------- SAP purchase orders (Inventory, PMO only) ----------
export function inventoryBlock(rows: Row[], scopedTo: string, items: Row[]): string {
  const pkr = rows.filter((r) => !r.currency || r.currency === "PKR");
  const tot = pkr.reduce((a, r) => a + num(r.total), 0), open = pkr.reduce((a, r) => a + num(r.open_value), 0);
  const sup = new Map<string, { t: number; n: number }>();
  for (const r of pkr) { const k = String(r.supplier_name ?? "unknown"); const s = sup.get(k) ?? { t: 0, n: 0 }; s.t += num(r.total); s.n++; sup.set(k, s); }
  const ds = (s: string) => pkr.filter((r) => r.delivery_status === s).length;
  const top = [...sup].sort((a, b) => b[1].t - a[1].t).slice(0, 12).map(([k, v], i) => `${i + 1}. ${k}: ${fig(v.t)} (${v.n} lines)`).join("; ");
  return `<sap_purchase_orders scope="${scopedTo}" note="active SAP ME2J purchase-order lines on the Inventory page (lines deleted in SAP or missing from the latest sheet left out); totals computed in code; PKR">\n` +
    `Lines: ${pkr.length} | PO value ${fig(tot)} | still to be delivered (open value) ${fig(open)} | delivered ${ds("delivered")}, partly delivered ${ds("partly")}, not delivered ${ds("not_delivered")}` +
    `${rows.length > pkr.length ? ` | ${rows.length - pkr.length} non-PKR lines not in these totals` : ""}\nTop suppliers by PO value: ${top || "none"}\n` +
    (items.length ? `Lines (largest first):\n${items.map((r) => `- PO ${r.po_number}/${r.po_item} ${String(r.po_date ?? "").slice(0, 10)} | ${clipS(r.supplier_name, 50)} | ${clipS(r.description, 80)} | qty ${r.qty ?? ""} ${r.unit ?? ""} | total ${fig(r.total)} | ${r.delivery_status ?? ""} | open ${fig(r.open_value)}`).join("\n")}\n` : "") +
    `</sap_purchase_orders>`;
}

// ---------- lessons learned ----------
export function lessonBlock(rows: Row[], projName: Map<string, string>): string {
  return `<lessons_learned note="lessons recorded on the Lessons tab of projects; ${rows.length} in all">\n` +
    rows.map((r) => `- ${clipS(projName.get(r.project_id) ?? "", 70)} | ${clipS(r.title, 100)} | ${r.category ?? ""}${r.phase ? ", " + r.phase : ""} | what happened: ${clipS(r.what_happened, 200)} | went well: ${clipS(r.what_went_well, 140)} | went wrong: ${clipS(r.what_went_wrong, 140)} | recommendation: ${clipS(r.recommendation, 180)} | logged by ${r.logged_by_name ?? ""} ${String(r.created_at ?? "").slice(0, 10)}`).join("\n") +
    `\n</lessons_learned>`;
}

/** Ref codes the model may leak into prose ("[P12]", "(M3)") are removed from the shown answer. */
export const stripRefs = (s: string) => String(s ?? "").replace(/\s?[\[(](?:[PMDQFR]\d{1,4})(?:\s*,\s*[PMDQFR]\d{1,4})*[\])]/g, "");
