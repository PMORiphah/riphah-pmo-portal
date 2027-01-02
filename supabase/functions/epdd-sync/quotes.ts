/* ─────────────────────────────────────────────────────────────────────────────
   WHAT IS SAID ABOUT A PDD'S QUOTATIONS (a file of its own since 2 Jan 2027)

   Claude reads the papers: vendor, total, priced lines, and which line of the cost
   table each quoted item is ("HP ProBook 450" is the line "Laptop"). Until then the
   code guessed that from the words, and was often wrong. Here the amounts are
   compared, and one result is written: status, sentence, list, and a reply for the
   requester when something is to be done. People are asked to correct things on its
   basis, so every sentence says what stands on the two papers, item beside item,
   and nothing that only may be so.

   1  The papers, and what each one says about which cost lines.
   2  Where the printed totals belong, and what each cost line has: its price,
      another price or number of pieces, or no quotation.
   3  One result.

   What Claude read is stored beside the result (Check.read). After a change here,
   raise RULES: the stored readings are compared again, without asking Claude.
   scripts/check/quotes.ts holds the situations of real papers with invented items.
   ───────────────────────────────────────────────────────────────────────────── */

import type { Check } from "./review.ts";
import { fmt, norm } from "./say.ts";

type Row = Record<string, unknown>;
export type QuoteResult = Pick<Check, "status" | "detail" | "items" | "comment">;
/** What Claude read: the papers, and the cost lines that are no item but a charge (tax, delivery, installation). `lines`: how many of each paper were asked
 *  for, where it was not MAX_LINES. */
export type Reading = { quotations: Row[]; charge_lines: number[]; lines?: number };
/** A line of the cost table. `charge`: no quotation has to show it. */
type Cost = { n: number; d: string; q: number; u: number; t: number; charge: boolean };
/** A priced line of a paper. `qty`: 0 when none was read. `of`: the cost lines that stand for this item. `unlike`: what is different from them ("8 TB instead of 10 TB"). */
type Item = { d: string; qty: number; amt: number; of: number[]; unlike: string };
/** `sheet`: a comparative statement. `what`: what a paper is that is no quotation. `total`: 0 when none is printed. `net`: before tax, when printed. `old`: its date, when it is more than
 *  half a year older than the PDD. `of`: the cost lines the whole paper is for. `blank`: cost lines that it names without a price. `scale`: what its lines are multiplied with to come to its
 *  total (tax, discount). `cut`: so many lines were read, and there are more. `complete`: every line was read, and they come to the total. `top`: what comes on top of the
 *  total ("delivery is extra"). `times`: in how many files it stands. */
type Paper = { vendor: string; boq: boolean; offer: boolean; sheet: boolean; what: string; currency: string; total: number; net: number; label: string; old: string; taxed: unknown; of: number[]; items: Item[]; blank: number[]; scale: number; cut: number; complete: boolean; top: Item[]; times: number };
/** What one paper says about one cost line, or about several that it gives together. `whole`: by its total. */
type Part = { k: number; ns: number[]; ls: Item[]; whole?: true };
/** That an amount stands in the cost table: in words where it is not plain, `net`: without the tax, `single`: as the price of one piece of several, `set`: as the sum of
 *  these items. */
type Found = { text?: string; net?: boolean; single?: boolean; twice?: number; set?: Item[] };
type Place = { text: string; lines: number[]; whole?: boolean; exact?: boolean; net?: boolean; single?: boolean };
/** A cost line (or several) for which a paper `x` has something else. `number`: the price of one piece is the same, `net`: before the tax that the paper adds and the cost
 *  table does not have. `gap`: how much it is about. `unlike`: as in Item. `begun`: of a list that goes on, what was read of a lump sum; the rest may stand further on. */
type Differ = { x: Paper; ns: number[]; gap: number; number: boolean; net: boolean; begun: boolean; unlike: string[]; text: string; short: string };

export const RULES = 5;
export const BOQ_RE = /\bBOQ\b|bill of quantit/i;
export const MAX_LINES = 60;                                         // lines asked for per paper (until 2 Jan 2027: 40)
const TOL = 0.01;                                                    // 1% between a quotation and the cost table
const OLD_DAYS = 180;
const RATES = [1.05, 1.1, 1.13, 1.15, 1.16, 1.17, 1.18], isRate = (f: number) => RATES.some((r) => Math.abs(f - r) < 0.002);      // sales taxes of Pakistan and its provinces
const MONTHLY = /\b(per|a|each|every) month\b|\/ ?(month|mo)\b|\bmonthly\b/i;      // a price by the month; "12 months warranty" is none
/** "Contingency Cost", "10% Contingency", "Contigency", "Cntiengency" */
export const isContingency = (d: string) => /^.{0,25}\bc[a-z]{0,3}t[a-z]{0,5}g[a-z]{0,3}n[ct]/i.test(d.trim());

const rupee = (x: number, target: number, by = 1) => target > 0 && x > 0 && Math.abs(x - target) <= by;
const close = (x: number, target: number) => isFinite(target) && target > 0 && x > 0 && Math.abs(x - target) <= Math.max(1, target * TOL);
/** Does a text name this number? "Sofa set, 7 seater", "2x lifts", "two lifts" */
const says = (d: string, k: number) => new RegExp(`(?<![\\d.,])0*${k}(?!\\d|[.,]\\d)|\\b${["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][k] || "—"}\\b`, "i").test(d);
/** 183,970 is hardly the price of two things; 5,000 is. */
const odd = (x: number) => Math.round(x) % 100 !== 0;
const money = (n: number) => Math.abs(n - Math.round(n)) < 0.005 ? fmt(Math.round(n)) : n.toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** An amount with its tax or discount, in whole rupees: the rate comes from two rounded totals. */
const times = (n: number, f: number) => f === 1 ? n : Math.round(n * f);
const s = (n: number) => n === 1 ? "" : "s";
const clip = (x: string, n = 50) => x.length > n ? x.slice(0, n).replace(/\s+\S*$/, "").replace(/[\s,;:–-]+$/, "") + "…" : x.replace(/[\s,;:–-]+$/, "");
/** The names of several items, cut so that they stay different: "Plasma pen, portable… for 1 set" and "Plasma pen, portable… for 2 sets or more". */
const names = (ls: Item[], n = 50) => ls.map((l) => { const c = clip(l.d, n); return ls.some((o) => o.d !== l.d && clip(o.d, n) === c) ? `${clip(l.d, n / 2)} ${l.d.slice(-n / 2).replace(/^\S*\s+/, "")}` : c; });
const and = (xs: (string | number)[]) => xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : `${xs[0] ?? ""}`;
/** 1, 2, 5–9 */
const span = (ns: number[]) => ns.reduce<number[][]>((a, n) => { const run = a[a.length - 1]; if (run && n === run[run.length - 1] + 1) run.push(n); else a.push([n]); return a; }, [])
  .map((r) => r.length > 2 ? `${r[0]}–${r[r.length - 1]}` : r.join(", ")).join(", ");
const sorted = (ns: Iterable<number>) => [...new Set(ns)].sort((a, b) => a - b);
const add = (ns: number[]) => ns.reduce((a, x) => a + x, 0);
/** "Rs.", "Pak Rs", "Rupees" and "PKR" are one. */
const code = (c: string) => { const x = c.toUpperCase().replace(/[^A-Z$₨]/g, ""); return /^(PAK(ISTANI?)?)?(RS|PKR|RUPEES?|₨)$/.test(x) ? "PKR" : /^(US)?(\$|DOLLARS?)$/.test(x) ? "USD" : x; };
const firm = (x: Paper) => x.vendor.toLowerCase().replace(/[^a-z0-9]/g, ""), sameFirm = (a: Paper, b: Paper) => !firm(a) || !firm(b) || firm(a).startsWith(firm(b)) || firm(b).startsWith(firm(a));
const each = (l: Item) => l.amt / (l.qty || 1), level = (ls: Item[]) => ls.every((l) => Math.abs(each(l) - each(ls[0])) < 0.006);
/** Several lines at one price are one item ("lab 1", "lab 2"), and the same number of each is a set (computer, screen, keyboard) where the cost line counts
 *  `sets`; otherwise nothing is said of a number. */
const asOne = (ls: Item[], sets: boolean) => level(ls) ? { qty: add(ls.map((l) => l.qty || 1)), u: each(ls[0]) }
  : sets && ls.every((l) => l.qty > 1 && l.qty === ls[0].qty) ? { qty: ls[0].qty, u: add(ls.map(each)) } : null;
/** "Grand total (for 2 pieces; with tax)" stands in brackets itself: "Grand total; for 2 pieces; with tax". */
const flat = (t: string) => { const m = /^([^()]+?) \((.*)\)$/.exec(t); let open = 0; return m && m[2].length > 8 && [...m[2]].every((c) => (open += c === "(" ? 1 : c === ")" ? -1 : 0) >= 0) ? `${m[1].replace(/:$/, "")}; ${m[2]}` : t; };
/** The amounts in the words beside a total: "three totals: 811,956.05 (No. 2617628), 74,812.00 and 216,305.18". */
const amounts = (t: string) => [...t.matchAll(/(?<![\d.,/-])(?:\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d{4,}\.\d{2})(?!\d|[.,]\d|\/\d)/g)].map((m) => Number(m[0].replace(/,/g, "")));
/** The day on a paper, as a time; of 9-12-2024 the later of the two that it may be. 0 when it is not clear. */
export function dayOf(t: string): number {
  const at = (y: number, m: number, d: number) => m >= 1 && m <= 12 && d >= 1 && d <= 31 ? Date.UTC(y < 100 ? 2000 + y : y, m - 1, d) : 0, month = (w: string) => "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(w.slice(0, 3).toLowerCase()) / 3 + 1;
  const NAME = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*", a = new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?[\\s,.-]*${NAME}[\\s,.-]*(\\d{4}|\\d{2})\\b`, "i").exec(t); if (a) return at(+a[3], month(a[2]), +a[1]);
  const b = new RegExp(`${NAME}[\\s.]*(\\d{1,2})(?:st|nd|rd|th)?[\\s,]+(\\d{4})\\b`, "i").exec(t); if (b) return at(+b[3], month(b[1]), +b[2]);
  const c = /\b(20\d\d)\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{1,2})\b/.exec(t); if (c) return at(+c[1], +c[2], +c[3]);
  const d = /\b(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{4}|\d{2})\b/.exec(t); return d ? Math.max(at(+d[3], +d[2], +d[1]), at(+d[3], +d[1], +d[2])) : 0;
}
/** Names of models: "KX1240CD", "ZT350E". */
const models = (d: string) => (d.toUpperCase().match(/\b(?=[A-Z0-9-]*\d[A-Z0-9-]*\d)(?=[A-Z0-9-]*[A-Z])[A-Z0-9][A-Z0-9-]{3,}[A-Z0-9]\b/g) ?? []) as string[];

/** Sizes that say what an item is. Left out is what may be something else: HP (a firm), years (a guarantee), feet (a length of work). */
const UNITS = [["TB", "TB"], ["GB", "GB"], ["MP", "MP|megapixels?"], ["ton", "tons?"], ["kVA", "k\\.?v\\.?a"], ["kW", "kW"], ["W", "W|watts?"], ["inch", "inch(?:es)?|\"|”|''"], ["litres", "lit(?:er|re)s?|ltrs?"], ["kg", "kgs?"], ["ports", "ports?"], ["seats", "seats?|seater"], ["users", "users?"]]
  // No part of a measure (2'-6", 2 x 1.5 ton), of a sum (3+1+1 seater) or of a range (1 to 1.5 ton), and no lower limit (at least 500 W, 500 W or more).
  .map(([name, unit]) => ({ name, at: new RegExp(`(?<![\\d.,]|['’′]\\s*-?\\s*|[x×*+/~–-]\\s*|\\b(?:to|or|and|least|than|min|minimum|max|maximum|above|over|below|under)\\.?\\s+)(\\d+(?:\\.\\d+)?)\\s*-?\\s*(?:${unit})(?![a-z])(?!\\s*(?:\\+|(?:or|and) (?:above|higher|more|better|larger|over)|min))`, "gi") }));
/** "8 TB instead of 10 TB": a size that the cost line and the quoted item both name once, and that is another one. Not where the number of pieces makes up for it
 *  (2 inverters of 40 kW for one of 80 kW), nor for 22 inch instead of 21.5. */
function otherSize(c: Cost, l: Item): string {
  for (const { name, at } of UNITS) { const [[a, a2], [b, b2]] = [c.d, l.d].map((d) => [...new Set([...d.matchAll(at)].map((m) => Number(m[1])))]), other = (x: number, y: number) => Math.abs(x - y) > 0.03 * x;
    if (a && b && !a2 && !b2 && other(a, b) && other(a * (c.q || 1), b * (l.qty || 1))) return `${b} ${name} instead of ${a} ${name}`; }
  return "";
}

// ── 1  The papers ────────────────────────────────────────────────────────────
function readPaper(q: Row, title: string, numbers: (v: unknown) => number[], made: number, most = MAX_LINES): Paper | null {
  const lines = ((q.lines as Row[]) || []).filter(Boolean), cut = lines.length >= (q.what === undefined ? 40 : most) ? lines.length : 0;
  const items = lines.map((l) => ({ d: norm(l.description), qty: Math.max(0, Number(l.qty) || 0), amt: Number(l.amount) || 0, of: numbers(l.cost_lines), unlike: clip(norm(l.unlike), 80) })).filter((l) => l.amt > 0);
  // No grand total but several, each of a quotation of its own: they are one where the items come to it.
  const printed = Math.max(0, Number(q.total) || 0), words = norm(q.total_label).replace(/^no (printed )?label[^;]*(;\s*(below it:)?|$)/i, "").replace(/[:;.,\s]+$/, "").trim(), all = add(items.map((l) => l.amt)), several = printed ? [] : amounts(words), together = add(several);
  const fits = several.length > 1 && all > 0 && (cut ? all <= together * (1 + TOL) : close(all, together)), total = printed || (fits ? together : 0), before = Number(q.total_before_tax), net = before < total && before > total * 0.7 ? before : 0;
  if (q.readable === false || !(total || items.length)) return null;
  // On top of the total: items of no cost line, where those of the cost lines come to the total by themselves, to the rupee, and all together do not.
  const comes = (x: number) => x > 0 && total > 0 && [total, ...(net ? [net] : RATES.map((r) => total / r))].some((t) => rupee(x, t, items.length));
  const ours = add(items.filter((l) => l.of.length).map((l) => l.amt)), top = comes(ours) && !comes(all) ? items.filter((l) => !l.of.length) : [];
  // Prices before tax: they come to the sum before tax, or are nearer to it than to the total (a line is missing); where no such sum is printed, the total is just a tax above them.
  const sum = all - add(top.map((l) => l.amt)), f = total && sum ? total / sum : 1, near = net > 0 && sum > net * 0.9 && Math.abs(sum - net) < Math.abs(sum - total), rate = near ? total / net : !net && isRate(f) ? f : 1;
  const scale = cut ? 1 : rate > 1.01 ? rate : f < 0.99 && f > 0.5 ? f : 1, day = dayOf(norm(q.quote_date)), own = sorted(items.flatMap((l) => l.of)), of = numbers(q.total_is_for);
  return { vendor: clip(norm(q.vendor).replace(/[\s,;:|/–-]*\[removed\]/g, ""), 60), boq: q.kind === "boq" || (q.kind !== "quotation" && BOQ_RE.test(title)), offer: !(q.kind === "comparison" || q.kind === "other") || BOQ_RE.test(title), sheet: q.kind === "comparison", what: clip(norm(q.what), 60),
    currency: norm(q.currency), total, net, taxed: q.tax_included, label: fits ? `${several.length} totals together` : total ? flat(words) : "", old: day && made && made - day > OLD_DAYS * 86_400_000 ? clip(norm(q.quote_date), 30) : "", items, top, times: 1, cut, scale,
    // A long list of which not every line was read: when all of them are for one cost line, its total is.
    of: cut && total && !of.length && own.length === 1 && items.every((l) => l.of.length) ? own : of, blank: sorted(lines.filter((l) => l.amount == null).flatMap((l) => numbers(l.cost_lines))), complete: !cut && items.length > 0 && (!total || total <= sum * scale * (1 + TOL)) };
}

/** The same paper in two files (a scan, or sent again) counts once. */
function once(papers: Paper[]): Paper[] {
  const out: Paper[] = [];
  for (const p of papers) {
    const i = out.findIndex((o) => {
      const [a, b] = o.items.length < p.items.length ? [o.items, p.items] : [p.items, o.items];
      return o.total === p.total && code(o.currency) === code(p.currency) && sameFirm(o, p) && (o.total > 0 || a.length > 0) && a.filter((l) => b.some((x) => x.amt === l.amt)).length * 2 >= a.length;
    });
    if (i < 0) out.push(p);
    else { const o = out[i], keep = p.items.length > o.items.length ? p : o; out[i] = { ...keep, vendor: keep.vendor || p.vendor || o.vendor, of: keep.of.length ? keep.of : [...p.of, ...o.of], times: o.times + 1 }; }
  }
  return out;
}

/** What a paper says about the cost lines: its items by cost line, those that share an item or a line together; or its total, where it is for certain lines. */
function partsOf(x: Paper, k: number): Part[] {
  let parts: Part[] = [];
  for (const l of x.items) if (l.of.length) {
    const mine = parts.filter((p) => p.ns.some((n) => l.of.includes(n)));
    parts = [...parts.filter((p) => !mine.includes(p)), { k, ns: sorted([...mine.flatMap((p) => p.ns), ...l.of]), ls: [...mine.flatMap((p) => p.ls), l] }];
  }
  if (x.total && x.of.length && parts.every((p) => p.ns.every((n) => x.of.includes(n)))) { const whole: Part = { k, ns: x.of, ls: [{ d: "", qty: 1, amt: x.total, of: x.of, unlike: "" }], whole: true }; parts = x.cut ? [whole] : [whole, ...parts]; }
  return parts;
}

/** The result for the check "Quotations match the cost table". `made`: the day of the PDD. `files`: in the order in which Claude got them. `unread`: there are quotation files that nobody read. */
export function compareQuotations(p: { items: Row[]; grand: number; currency: string; made?: number }, read: Reading, files: { title: string }[], unread = false): QuoteResult {
  const cur = p.currency, grand = p.grand, file = (q: Row) => String(files[Number(q.file_number) - 1]?.title ?? ""), quotations = (read.quotations || []).filter((q) => q && q.kind !== "own");
  const own = new Set((read.quotations || []).filter((q) => q?.kind === "own").map((q) => Number(q.file_number)));      // the requester's own lists: no source for a price
  /** "3 × PKR 5,000"; "1 × PKR 5,000" where the number of pieces matters (`count`). */
  const PKR = (n: number, c = cur) => `${c} ${money(n)}`, pieces = (q: number, u: number, count = false, c = cur) => q > 1 || (count && q > 0) ? `${fmt(q)} × ${PKR(u, c)}` : PKR(u, c);

  // The cost table. A charge needs no quotation, unless it is a large part of the cost.
  const charge = new Set((read.charge_lines || []).map(Number)), isTax = (d: string) => /\b(tax(es)?|g\.?s\.?t|p\.?s\.?t|vat)\b/i.test(d);
  const items: Cost[] = p.items.map((it, i) => { const d = norm(it.description), t = Number(it.total) || 0, q = Number(it.qty) || 0;
    return { n: i + 1, d, t, q, u: Number(it.unit_cost) || (q > 0 ? t / q : t), charge: isContingency(d) || (charge.has(i + 1) && t <= grand * 0.3) }; });
  const costed = items.filter((it) => !it.charge && it.t > 0), contingency = add(items.filter((it) => isContingency(it.d)).map((it) => it.t)), less = grand - contingency;
  const line = (n: number) => items[n - 1], T = (ns: number[]) => add(ns.map((n) => line(n).t)), label = (ns: number[]) => `Line${s(ns.length)} ${span(ns)} (${clip(line(ns[0]).d) || "no description"})`, nums = (xs: Cost[]) => span(xs.map((x) => x.n));
  // The tax as a line of its own: its rate, on the items alone or with the other charges.
  const tax = add(items.filter((it) => it.charge && isTax(it.d)).map((it) => it.t)), rates = [T(costed.map((it) => it.n)), less - tax].map((x) => 1 + tax / x), taxes = tax > 0 && less > tax ? [1, rates.find(isRate) ?? rates[0]] : [1], taxLine = taxes.length > 1;
  const numbers = (v: unknown) => sorted((Array.isArray(v) ? v : []).map(Number).filter((n) => line(n)?.t > 0));

  const papers = quotations.map((q) => readPaper(q, file(q), numbers, p.made ?? 0, read.lines)), all = papers.filter((x): x is Paper => !!x), lost = quotations.filter((q) => q.readable === false).map((q) => file(q) || `file ${q.file_number}`);
  // Claude says what is different from the cost line; a size that it passed over is found here.
  for (const x of all) for (const l of x.items) if (!l.unlike && l.of.length === 1 && x.items.filter((o) => o.of.includes(l.of[0])).length === 1) l.unlike = otherSize(line(l.of[0]), l);
  const isSame = (x: Paper) => !code(x.currency) || code(x.currency) === code(cur), quotes = once(all.filter((x) => x.offer)), same = quotes.filter(isSame), many = same.length > 1, boqs = same.length > 0 && same.every((x) => x.boq);
  const beside = once(all.filter((x) => !x.offer)), others = beside.filter(isSame);      // comparative statements, estimates, pages of a web shop
  const name = (x: Paper) => x.boq ? x.vendor ? `BOQ of ${x.vendor}` : "BOQ" : x.vendor || "vendor not named", from = (x: Paper) => x.boq ? `the BOQ${many && x.vendor ? ` of ${x.vendor}` : ""}` : `the quotation${many && x.vendor ? ` of ${x.vendor}` : ""}`;
  const desc = (x: Paper, net = false) => { const c = x.currency || cur;
    if (!x.total) return `${name(x)}: ${x.items.length && x.items.length < 3 ? x.items.map((l, i) => `“${names(x.items)[i]}” ${pieces(l.qty, each(l), false, c)}`).join(", ") : "prices without a total"}`;
    return net ? `${name(x)}: ${PKR(x.net)} before tax (${money(x.total)} with tax)` : `${name(x)}: ${PKR(x.total, c)}${x.label ? ` (${x.label})` : ""}`; };
  /** What an amount may be multiplied with: its paper's tax or discount; `net` when it is in the cost table only without the tax. */
  const scalesOf = (x: Paper, whole = false): [number, boolean][] => { const f = x.net ? x.total / x.net : 1;
    return whole ? [[1, false], ...(x.net ? [[1 / f, true] as [number, boolean]] : [])] : x.scale > 1 ? [[x.scale, false], [1, true]] : x.scale < 1 ? [[x.scale, false], [1, false]] : [[1, false], ...(x.complete || !x.net ? [] : [[f, false] as [number, boolean]])]; };

  // ── 2  Where does each amount belong? ──────────────────────────────────────
  // parts, gives, places: of each paper, what it says, the cost lines whose price it gives, and where its total belongs. has: of each cost line, the paper with its price.
  // full: the cost lines of which a paper has the price of all pieces.
  type View = { parts: Part[][]; gives: Set<number>[]; places: (Place | null)[]; has: Map<number, Found & { k: number }>; full: Set<number> };
  const view = (papers: Paper[]): View => {
    const agree = (p: Part): Found | null => {
      const x = papers[p.k], cs = p.ns.map(line), c = cs[0], sum = add(p.ls.map((l) => l.amt)), one = p.ls.every((l) => l.qty <= 1), u = cs.every((x) => Math.abs(x.u - c.u) < 0.5) ? c.u : 0;
      const near = x.cut && p.ls.length > 1 ? rupee : close;      // of a list that goes on, only a sum that is exactly the price
      for (const [f, net] of scalesOf(x, p.whole)) for (const g of taxes) { const inFull = near(sum * f, T(p.ns) * g); if (inFull || (one && u && near(sum * f, u * g))) return { net, single: !inFull }; }
      if (p.ns.length > 1) return null;
      // A subscription is quoted by the month and costed by the year: 12 months, with what is paid once.
      for (const l of p.ls) if (MONTHLY.test(l.d) || MONTHLY.test(c.d)) for (const t of [c.t, c.u]) if (close(12 * l.amt + sum - l.amt, t))
        return { text: `cost line ${c.n} (12 months at ${PKR(l.amt)}${sum > l.amt ? ` + ${money(sum - l.amt)} once` : ""} = ${PKR(t)})` };
      // One sum for several pieces, to the rupee, where the cost line says so ("sofa set, 7 seats"). The paper's own words may say that its total is for all of them.
      const k = Math.round(c.t / sum), all = Number(/\bfor (?:the )?0*(\d{1,2})\b/i.exec(x.label)?.[1]) === k;
      return c.q <= 1 && k >= 2 && k <= 20 && rupee(k * sum, c.t, k) && (all || says(c.d, k)) ? { text: `cost line ${c.n} as ${k} × the quotation (${PKR(c.t)})`, ...(all ? { twice: k } : {}) } : null;
    };
    /** One of several quoted lines is the cost line by itself (one of two models that were offered). Not where one item is split over several cost lines: that is
     *  compared as a whole. */
    const alone = (p: Part, c: Cost): Found | null => {
      if (p.ns.length > 1 && !p.ns.some((n) => Math.abs(line(n).u - c.u) > 0.5)) return null;
      const hits = p.ls.filter((l) => l.of.includes(c.n)).flatMap((l) => scalesOf(papers[p.k], p.whole).flatMap(([f]) => taxes.flatMap((g) => { const same = l.qty <= 1 || l.qty === c.q;
        return (same || c.q <= 1) && close(l.amt * f, c.t * g) ? [false] : same && close(each(l) * f, c.u * g) ? [true] : []; })));
      return hits.length ? { single: hits.every(Boolean) } : null;
    };
    /** A cost line that is several of the quoted items, though not all that Claude took for it ("amplifier with speakers" without the cable, with the microphone),
     *  to the rupee: one of each for one piece, or as many of each as the cost line has pieces. Only where one choice alone comes to the price, and the price is
     *  no round one: else it may be chance. */
    const setOf = (p: Part): Found | null => {
      const c = line(p.ns[0]), ls = papers[p.k].items.filter((l) => l.of.includes(c.n) || !l.of.length), hits: Item[][] = [];
      if (p.whole || p.ns.length > 1 || !odd(c.u) || ls.length > 10) return null;
      const forAll = (set: Item[]) => c.q <= 1 || set.every((l) => l.qty === c.q);
      for (let m = 1; m < 2 ** ls.length; m++) { const set = ls.filter((_, i) => m >> i & 1);
        if (set.length > 1 && rupee(add(set.map((l) => l.amt)), forAll(set) ? c.t : c.u, set.length) && set.filter((l) => l.of.length).length * 2 > set.length) hits.push(set); }
      return hits.length === 1 ? { set: hits[0], single: !forAll(hits[0]) } : null;
    };
    const parts = papers.map(partsOf), gives = papers.map(() => new Set<number>()), has: View["has"] = new Map(), full = new Set<number>();
    const less_ = (a: Found) => (a.net ? 2 : 0) + (a.single ? 1 : 0), put = (ns: number[], k: number, a: Found) => { for (const n of ns) { gives[k].add(n); if (!a.single) full.add(n); if (!has.has(n) || less_(a) < less_(has.get(n)!)) has.set(n, { ...a, k }); } };
    for (const p of parts.flat()) { const a = agree(p); if (a) put(p.ns, p.k, a); else for (const n of p.ns) { const b = alone(p, line(n)); if (b) put([n], p.k, b); } }
    const places = papers.map((x, k): Place | null => {
      const set = sorted(parts[k].flatMap((p) => p.ns)), c = line(set[0]), all = set.every((n) => gives[k].has(n)) && x.items.every((l) => l.of.length), amounts: [number, boolean][] = x.total ? [[x.total, false], ...(x.net ? [[x.net, true] as [number, boolean]] : [])] : [];
      const whole = (is: typeof rupee): Place | undefined => { for (const [a, net] of amounts) {
        if (is(a, grand)) return { text: `the grand total ${PKR(grand)}`, lines: costed.map((it) => it.n), whole: true, exact: is === rupee, net };
        if (contingency > 0 && is(a, less)) return { text: `the grand total less contingency (${PKR(grand)} − ${money(contingency)} = ${money(less)})`, lines: costed.map((it) => it.n), whole: true, exact: is === rupee, net }; } };
      const own = (): Place | undefined => { for (const [a, net] of amounts) if (set.length) {
        if (rupee(a, T(set), set.length) || (all && close(a, T(set)))) return { text: set.length > 1 ? `cost lines ${span(set)} together` : `cost line ${c.n} (${PKR(c.t)})`, lines: set, exact: set.length === 1 || rupee(a, T(set), set.length), net };
        if (set.length === 1 && c.q > 1 && close(a, c.u) && parts[k].every((p) => p.ls.every((l) => l.qty <= 1))) return { text: `the unit cost of cost line ${c.n} (${fmt(c.q)} × ${PKR(c.u)})`, lines: set, exact: true, net, single: true }; } };
      const said = (): Place | undefined => { const p = parts[k].find((p) => p.whole) ?? (parts[k].length === 1 && all ? parts[k][0] : null), a = p && agree(p); return a?.text ? { text: a.text, lines: p!.ns, exact: true } : undefined; };
      const alike = (): Place | undefined => { for (const [a, net] of set.length ? [] : amounts) { const it = odd(a) && costed.find((x) => rupee(a, x.t)); if (it) return { text: `cost line ${it.n} (${PKR(it.t)})`, lines: [it.n], exact: true, net }; } };
      // A total that is only near the whole cost must be for the whole: no cost line that is not on the paper; where not every line was read, at least half of the cost.
      const most = !set.length || (x.complete ? costed.every((it) => set.includes(it.n)) : T(set) * 2 >= T(costed.map((it) => it.n)));
      return whole(rupee) ?? own() ?? (most ? whole(close) : undefined) ?? said() ?? alike() ?? null;
    });
    places.forEach((x, k) => { if (x?.exact) put(x.lines, k, { net: x.net, single: x.single }); });
    // Several papers for one sum: of one firm, or of several to the rupee. Offers of several firms for the same pieces are never added up.
    for (const c of items) if (!has.has(c.n)) {
      const ps = parts.flat().filter((p) => p.ns.length === 1 && p.ns[0] === c.n && !parts[p.k].some((o) => o !== p && o.whole)), sum = add(ps.map((p) => add(p.ls.map((l) => l.amt)) * papers[p.k].scale));
      if (ps.length > 1 && (ps.every((p) => firm(papers[p.k]) && sameFirm(papers[p.k], papers[ps[0].k])) ? close(sum, c.t) : c.q <= 1 && rupee(sum, c.t, ps.length))) for (const p of ps) { put([c.n], p.k, {});
        places[p.k] ??= { text: `cost line ${c.n} (${PKR(c.t)}) together with ${ps.length === 2 ? "one other quotation" : `${ps.length - 1} other quotations`}`, lines: [c.n], exact: true }; }
    }
    for (const p of parts.flat()) if (!p.ns.some((n) => has.has(n))) { const a = setOf(p); if (a) put(p.ns, p.k, a); }
    return { parts, gives, places, has, full };
  };
  const mine = view(same), other = view(others), { parts, gives, places, has, full } = mine;
  /** The quotation for the whole cost, the nearest one first. */
  const rank = (y: Place | null) => !y?.whole ? 9 : (y.exact ? 0 : 1) + (y.net ? 2 : 0), w = places.reduce((a, y, k) => rank(y) < rank(places[a]) ? k : a, 0), main = places[w]?.whole ? same[w] : null;

  const sumOf = (p: Part) => add(p.ls.map((l) => l.amt)), ln = (a: number, b: number) => Math.abs(Math.log(a / b));
  /** As one item. No sets are they where the cost line counts as many pieces as there are different items, and one of each comes nearer to it ("lenses, 85 mm and 50 mm", 2 pieces). */
  const oneOf = (p: Part) => { const q = add(p.ns.map((n) => line(n).q)), o = asOne(p.ls, p.ns.some((n) => line(n).q > 1)); return o && !level(p.ls) && p.ls.length === q && ln(o.u, T(p.ns)) < ln(o.u, line(p.ns[0]).u) ? null : o; };
  /** On a list that goes on, the items for a lump sum: its parts, and no models to choose from, where together they come nearer to it than any one of them. */
  const heap = (x: Paper, p: Part) => x.cut > 0 && p.ls.length > 1 && p.ns.every((n) => line(n).q <= 1) && (x.boq || p.ls.every((l) => ln(sumOf(p), T(p.ns)) < ln(l.amt, T(p.ns))));
  /** Several items are added up where they are the works of a BOQ, where the paper's own total does so, or where they have one price ("lab 1", "lab 2"): else they may
   *  be models to choose from. */
  const sums = (x: Paper, p: Part) => !!p.whole || p.ls.length === 1 || x.boq || (x.total > 0 && x.complete) || (level(p.ls) && p.ls.every((l) => l.qty !== add(p.ns.map((n) => line(n).q)))) || heap(x, p);
  /** Another price or number of pieces: for each of these cost lines what the nearest paper has, beside the cost table. */
  const compare = (papers: Paper[], parts: Part[][], lines: Cost[], from: (x: Paper) => string): Differ[] => {
    // The cost line names a model, and the paper offers others beside it: that one is compared.
    const named = (p: Part): Part => { const all = p.ls.map((l) => models(l.d)), asked = p.ns.length === 1 && p.ls.length > 1 ? models(line(p.ns[0]).d) : [], i = all.findIndex((m, i) => asked.some((c) => m.includes(c) && all.every((o, j) => i === j || !o.includes(c))));
      return i >= 0 && all.every((m, j) => i === j || (!m.some((c) => asked.includes(c) && !all[i].includes(c)) && m.some((c) => !asked.includes(c)))) ? { ...p, ls: [p.ls[i]] } : p; };
    const off = (p: Part, amt: number, u: number) => Math.min(ln(amt * (p.whole ? 1 : papers[p.k].scale), T(p.ns)), u ? ln(u, line(p.ns[0]).u) : 9);
    const nearest = (p: Part) => [...p.ls].sort((a, b) => off(p, a.amt, each(a)) - off(p, b.amt, each(b)))[0];
    const far = (p: Part) => sums(papers[p.k], p) ? off(p, sumOf(p), oneOf(p)?.u ?? 0) : off(p, nearest(p).amt, each(nearest(p)));
    // Of a paper that is for certain cost lines its items say more than its total, unless they are not all there.
    const tells = (p: Part, n: number) => { const o = parts[p.k].some((o) => o.ns.includes(n) && !!o.whole !== !!p.whole); return !o || !!p.whole !== papers[p.k].complete; };
    const differ = new Map<Part, number[]>();
    for (const it of lines) { const p = parts.flat().filter((p) => p.ns.includes(it.n) && tells(p, it.n)).sort((a, b) => far(a) - far(b))[0]; if (p) differ.set(p, [...(differ.get(p) ?? []), it.n]); }
    return [...differ].map(([part, ns]) => {
      const p = named(part), x = papers[p.k], cs = p.ns.map(line), c = cs[0], q = add(cs.map((x) => x.q)), even = cs.every((x) => Math.abs(x.u - c.u) < 0.5), n = p.ls.length, all = sums(x, p), known = p.ls.every((l) => l.qty > 0), one = p.whole || !known ? null : all ? oneOf(p) : { qty: nearest(p).qty, u: each(nearest(p)) };
      /** The price of one piece is the same: as it stands (1), or with the tax that the cost table has as a line of its own. */
      const hit = one && even && one.qty !== q ? taxes.flatMap((g) => scalesOf(x).map(([f, net]) => ({ f, g, net }))).find(({ f, g }) => close(one.u * f, c.u * g)) : undefined, number = !!hit;
      // With the tax that the paper adds at its end, where the cost table has no line for it; with the discount.
      const f = taxLine && x.scale > 1 ? 1 : x.scale, word = f > 1 ? "with tax" : f < 1 ? "after the discount" : "", plain = f === 1 && x.scale > 1 ? " before tax" : "";
      const table = (count: boolean) => `${cs.length === 1 ? pieces(q, c.u, count) : even ? `${pieces(q, c.u)} in all` : `${PKR(T(p.ns))} in all`}${!one && all && !p.whole && n > 1 && cs.length === 1 && q > 1 ? ` = ${PKR(c.t)}` : ""}${plain}${hit && hit.g > 1 ? ` (${PKR(times(c.u, hit.g))} with tax)` : ""}`, count = !!one && (q > 1 || one.qty > 1), each_ = count && (all || n === 1 || n > 3 || p.ls.some((l) => l.qty > 1));
      const price = (qty: number, u: number, short: boolean, more = "") => short ? `${pieces(qty, times(u, f), each_ && !more)}${word ? ` ${word}` : plain}${more}` : `${pieces(qty, u, each_ && !more)}${more}${word ? ` (${PKR(times(u, f))} ${word})` : plain}`;
      // An item without a quantity: the price may be that of several pieces.
      const called = names(part.ls), item = (l: Item, short: boolean) => `${short ? "" : `“${called[part.ls.indexOf(l)]}”, `}${price(l.qty || 1, each(l), short, l.qty || (q <= 1 && l.amt * x.scale <= T(p.ns)) ? "" : " without a quantity")}`, together = (short: boolean) => one ? price(one.qty, one.u, short) : price(1, sumOf(p), short, known && !count ? "" : " ").replace(/ (?= \(|$)/, "");
      const more = x.cut ? " or more" : "", plus = heap(x, p) ? more : "", quoted = (short: boolean) => p.whole ? PKR(x.total) : n === 1 ? item(p.ls[0], short) : all ? short ? `${one ? "" : "together "}${together(true)}${plus}` : `${n > 3 ? `${n}${more} items` : p.ls.map((l) => item(l, false)).join(" and ")}, together ${together(false)}${plus}`
        : n > 3 ? `${short ? "" : `${n}${more} items for ${cs.length > 1 ? "these lines" : "this line"}, the nearest in price `}${item(nearest(p), short)}` : p.ls.map((l) => item(l, short)).join(" / ");
      const ns_ = p.ns.length > 3 ? span(p.ns) : and(p.ns), rest = part.ls.filter((l) => !p.ls.includes(l)), beside = rest.length > 2 ? `, and ${rest.length} other models` : rest.length ? `, and as another model ${rest.map((l) => item(l, false)).join(" and ")}` : "";
      return { x, ns, number, net: !!hit?.net, begun: heap(x, p) && sumOf(p) <= T(p.ns) * (1 + TOL), unlike: p.ls.map((l) => l.unlike), gap: Math.abs((all ? sumOf(p) : nearest(p).amt) * (p.whole ? 1 : x.scale) - T(p.ns)), text: `${label(p.ns)}: ${from(x)} ${p.whole ? "comes to" : "has"} ${quoted(false)}${beside}; the cost table has ${table(count)}.`,
        short: number ? `${ns_} (quoted ${fmt(one!.qty)}, in the cost table ${fmt(q)})` : `${ns_} (${all || n < 4 ? "quoted" : "nearest quoted price"} ${quoted(true)}${rest.length ? `, another model ${item(rest[0], true)}` : ""}, in the cost table ${table(count)})` }; });
  };
  // First the quotations; about a cost line on which they say nothing, the other papers.
  const source = (xs: Paper[]) => { const names = [...new Set(xs.map((x) => [x.vendor, x.what].filter(Boolean).join(", ")))].filter(Boolean).slice(0, 3); return `${xs.every((x) => x.sheet) ? "the comparative statement" : "another paper"}${names.length ? ` (${names.join("; ")})` : ""}`; };
  const byQuote = compare(same, parts, items.filter((it) => it.t > 0 && !has.has(it.n)), from), told = new Set([...has.keys(), ...byQuote.flatMap((x) => x.ns)]);
  const begun = byQuote.filter((x) => x.begun), differs = [...byQuote, ...compare(others, other.parts, costed.filter((it) => !told.has(it.n) && !other.has.has(it.n)), (x) => source([x]))].filter((x) => !begun.includes(x)).sort((a, b) => a.ns[0] - b.ns[0]), onlyNumber = differs.filter((x) => x.number), price = differs.filter((x) => !x.number);

  // Cost lines without a quotation in this currency. `open`: nothing says a price; `blank`: of these, what a quotation names without a price.
  const seen = new Set([...told, ...differs.flatMap((x) => x.ns)]), rest = costed.filter((it) => !seen.has(it.n));
  const abroad = quotes.filter((x) => !isSame(x)), foreign = rest.filter((it) => abroad.some((x) => x.of.includes(it.n) || x.items.some((l) => l.of.includes(it.n))));
  const inOther = rest.filter((it) => !foreign.includes(it) && other.has.has(it.n)), open = rest.filter((it) => !foreign.includes(it) && !inOther.includes(it)), blank = open.filter((it) => same.some((x) => x.blank.includes(it.n))), none = open.filter((it) => !blank.includes(it));
  const fit = costed.filter((it) => has.has(it.n)).length, untaxed = taxLine ? [] : costed.filter((it) => has.get(it.n)?.net || differs.some((x) => x.net && x.ns.includes(it.n))), byBoq = costed.filter((it) => has.has(it.n) && !same.some((x, k) => !x.boq && gives[k].has(it.n)));
  /** The cost table follows this quotation and no other: what is remarked of a quotation is then remarked of this one. */
  const sole = main && (places[w]!.exact || !differs.length) ? main : null, heard = (x: Paper) => !sole || x === sole;
  // Of the papers that have a price of the cost table, or are compared with it: prices that are without tax in their own words, where the cost table has no line for
  // it; and a date of long ago.
  const told_ = (x: Paper) => [...differs, ...begun].some((d) => d.x === x), bare = taxLine ? [] : same.filter((x, k) => heard(x) && x.taxed === false && (told_(x) || costed.some((it) => gives[k].has(it.n) && !has.get(it.n)?.net)));
  // When one of the papers that count is of long ago, the others are named too: else they pass for new ones.
  const dated = same.filter((x, k) => heard(x) && x.old && (parts[k].length || gives[k].size)), old = dated.some((x) => told_(x) || gives[same.indexOf(x)].size) ? dated : [];
  const bareOne = bare.length === 1 && bare[0].items.length < 2, bareText = `The price${bareOne ? "" : "s"} of ${and(bare.map((x) => x.vendor || (x.boq ? "the BOQ" : "the quotation")))} ${bareOne ? "is" : "are"} without tax`;
  const counts = (x: Paper) => heard(x) && (told_(x) || gives[same.indexOf(x)].size > 0), part = (x: Paper, ls: Item[]) => add(ls.map((l) => l.amt)) > TOL * (x.total || add(x.items.map((l) => l.amt)));
  const onTop = same.filter((x) => counts(x) && part(x, x.top)), nameless = same.filter((x) => counts(x) && !x.boq && !x.vendor);
  /** "the amount in words says eight million": where it is another one than in figures. */
  const torn = same.filter(counts).flatMap((x) => { const t = x.label.split(/;\s*/).find((t) => /\bwords\b/i.test(t)); return t ? [{ x, t: clip(t, 120) }] : []; });
  /** The price of one piece was found, not that of all, and no sentence has said so yet. */
  const singles = costed.filter((it) => has.has(it.n) && !full.has(it.n) && !places[has.get(it.n)!.k]?.single);
  // Another vendor asks less for a cost line: for as many pieces, and for as many different items as the paper that is beside it, with the tax that its prices do not have.
  const everyone = [...same.map((x, k) => ({ x, ps: parts[k] })), ...others.map((x, k) => ({ x, ps: other.parts[k] }))];
  const cheaper = sole ? [] : costed.flatMap((it) => {
    const asks = ({ x, ps }: { x: Paper; ps: Part[] }) => { const p = ps.find((p) => !p.whole && p.ns.length === 1 && p.ns[0] === it.n) ?? ps.find((p) => p.ns.length === 1 && p.ns[0] === it.n), one = p && !p.whole ? oneOf(p) : null;
      if (!p || !sums(x, p) || (!one && it.q > 1) || (x.cut && !p.whole && p.ls.length > 1)) return null;
      const amt = one ? one.u * (it.q || 1) : sumOf(p), f = p.whole || (taxLine && x.scale > 1) ? 1 : x.scale;
      return { x, n: p.ls.length, amt: times(amt, f) * (!taxLine && f === 1 && x.taxed === false ? 1.18 : 1), text: `${name(x)} ${PKR(times(amt, f))}${f > 1 ? " with tax" : x.taxed === false || (taxLine && x.scale > 1) ? " before tax" : ""}` }; };
    const k = has.get(it.n)?.k, o = other.has.get(it.n)?.k, by = k != null ? same[k] : [...differs, ...begun].find((x) => x.ns.includes(it.n))?.x ?? (o != null ? others[o] : null), mine = by && asks(everyone.find((e) => e.x === by)!);
    const low = !by ? null : everyone.filter((e) => e.x !== by && !e.x.boq && firm(e.x) && firm(by) && !sameFirm(e.x, by)).map(asks).filter((a) => !!a && a.n >= (mine?.n ?? 1) && a.amt < Math.min(it.t, mine?.amt ?? it.t) * (1 - TOL)).sort((a, b) => a!.amt - b!.amt)[0];
    return low ? [{ n: it.n, less: it.t - low.amt, text: `${it.n} (${low.text}, in the cost table ${PKR(it.t)})` }] : []; });
  const asksLess = [...cheaper].sort((a, b) => b.less - a.less).slice(0, 4).sort((a, b) => a.n - b.n), lessText = cheaper.length ? `Another vendor asks less for line${s(cheaper.length)} ${asksLess.map((x) => x.text).join("; ")}${cheaper.length > 4 ? ` and ${cheaper.length - 4} more` : ""}.` : "";
  /** Papers of which not every line was read: nothing is called missing beside them. */
  const cuts = open.length || begun.length ? same.filter((x) => x.cut) : [];
  /** What the paper has beside the cost table. */
  const inSet = new Set([...has.values()].flatMap((a) => a.set ?? []));
  const beyond = (x: Paper) => { const ls = x.items.filter((l) => !l.of.length && !inSet.has(l) && !x.top.includes(l)), sum = add(ls.map((l) => l.amt)), net = x.scale > 1 ? " before tax" : ""; return !ls.length || sum * x.scale <= TOL * (x.total || add(x.items.map((l) => l.amt)) * x.scale) ? ""
    : ls.length === 1 ? `the quoted item “${clip(ls[0].d)}” (${PKR(sum)}${net}) is not in the cost table` : `${ls.length}${x.cut ? " or more" : ""} of the quoted items${x.total || x.boq ? ` (${PKR(sum)}${x.cut ? " or more" : ""} together${net})` : ""} are not in the cost table`; };

  // ── 3  One result ──────────────────────────────────────────────────────────
  // Another item than the cost line names, at whatever price.
  const unlike = costed.flatMap((it) => { const k = sole ? w : has.get(it.n)?.k, all = differs.find((x) => x.ns.includes(it.n))?.unlike ?? (k != null ? same[k].items.filter((l) => l.of.includes(it.n)).map((l) => l.unlike) : []), words = [...new Set(all.filter(Boolean))]; return words.length ? [{ n: it.n, words: words.slice(0, 2).join(" / ") }] : []; });
  const extras = [...(differs.length > 3 ? differs.map((x) => x.text) : []), ...(unlike.length > 3 ? unlike.map((x) => `${label([x.n])}: another item is quoted, ${x.words}.`) : [])];
  const count = (xs: Differ[]) => add(xs.map((x) => x.ns.length)), lines_ = (xs: { ns: number[] }[]) => `line${s(add(xs.map((x) => x.ns.length)))} ${span(sorted(xs.flatMap((x) => x.ns)))}`;
  const shut = `${lost.length === 1 ? "One file" : `${lost.length} files`} could not be read (${lost.join(", ")}).`, allNumber = !fit && onlyNumber.length > 0 && !price.length && !open.length && !begun.length;
  const top = none.length <= 7 ? none : [...none].sort((a, b) => b.t - a.t).slice(0, 6).sort((a, b) => a.n - b.n), more = none.filter((it) => !top.includes(it)), name_ = (it: Cost) => `${it.n} (${clip(it.d) || "no description"}, ${PKR(it.t)})`;      // the largest ones are named
  /** `told`: the first sentence already says that only the number of pieces differs. */
  const notes = (told = false) => (differs.length > 3 ? told ? "" : ` ${count(differs)} lines differ ${price.length ? `in price or quantity${onlyNumber.length ? `, ${count(onlyNumber)} of them only in the number of pieces` : ""}` : "in the number of pieces, not in the price of one"} (see the list).`
      : differs.map((x) => ` ${x.text}`).join("") + (onlyNumber.length && !told ? ` The price of one piece is the same${price.length ? ` on ${lines_(onlyNumber)}` : ""} (within 1%).` : ""))
    + begun.map((x) => ` ${x.text}`).join("")
    + [...has].map(([n, a]) => a.set ? ` ${a.single ? `One piece of line ${n} (${clip(line(n).d)})` : label([n])} comes to the same as ${a.set.length} quoted items together: ${names(a.set, 30).map((d, i) => `${d} ${money(a.set![i].amt)}`).join(" + ")} = ${PKR(add(a.set.map((l) => l.amt)))}.` : "").join("")
    + (unlike.length > 3 ? ` On ${unlike.length} lines another item is quoted than the cost table names (see the list).` : unlike.map((x) => ` ${label([x.n])}: another item is quoted, ${x.words}.`).join(""))
    + (singles.length ? ` For line${s(singles.length)} ${nums(singles)} the price of one piece is quoted; the cost table has ${singles.length === 1 ? fmt(singles[0].q) : "more"}.` : "")
    + (untaxed.length ? ` Cost line${s(untaxed.length)} ${nums(untaxed)} ${untaxed.length === 1 ? "has" : "have"} the price before tax; the tax is not in the cost table.` : "")
    + (bare.length ? ` ${bareText}, and the cost table has no line for the tax.` : "")
    + onTop.map((x) => ` On top of ${x.boq ? "the BOQ's total" : `the total of ${name(x)}`} ${x.top.length === 1 ? `comes “${clip(x.top[0].d)}”` : `come ${x.top.length} items`} (${PKR(add(x.top.map((l) => l.amt)))}${x.top.length > 1 ? " together" : ""}), which ${x.top.length === 1 ? "is" : "are"} not in the cost table.`).join("")
    + torn.map(({ x, t }) => ` ${from(x)[0].toUpperCase()}${from(x).slice(1)} is not clear about its total: ${t}.`).join("")
    + (nameless.length ? ` ${nameless.length === 1 ? `The quotation${nameless[0].total ? ` of ${PKR(nameless[0].total)}` : ""} names` : `${nameless.length} quotations name`} no vendor.` : "")
    + (lessText ? ` ${lessText}` : "")
    + (old.length ? ` Older than six months when the PDD was made: ${old.slice(0, 5).map((x) => `${name(x)}${x.total && firm(x) && same.some((o) => o !== x && firm(o) && sameFirm(o, x)) ? `, ${PKR(x.total)}` : ""} (${x.old})`).join("; ")}${old.length > 5 ? ` and ${old.length - 5} more` : ""}.` : "")
    + (inOther.length ? ` Cost line${s(inOther.length)} ${nums(inOther)} ${inOther.length === 1 ? "has its" : "have their"} price from ${source(inOther.map((it) => others[other.has.get(it.n)!.k]))}, not from a quotation.` : "")
    + (foreign.length ? ` Cost line${s(foreign.length)} ${nums(foreign)} ${foreign.length === 1 ? "is" : "are"} quoted in ${[...new Set(abroad.map((x) => x.currency.toUpperCase()))].join(" and ")}; compare by hand.` : "")
    + blank.map((it) => { const xs = same.filter((x) => x.blank.includes(it.n)); return ` Cost line ${name_(it)} is on ${xs.map(from).join(" and on ")}, but without a price.`; }).join("")
    + (none.length && (fit || differs.length || blank.length || same.some((x) => x.items.some((l) => l.of.length))) ? ` ${boqs ? "Neither a BOQ nor a quotation has an item" : "No quoted item was found"} for cost line${s(none.length)} ${top.map(name_).join("; ")}${more.length ? ` and ${more.length} more` : ""}${none.length > 1 ? `, together ${PKR(T(none.map((it) => it.n)))}` : ""}.` : "")
    + (lost.length ? ` ${shut}` : "") + (unread && open.length ? " Not every attached file was read; what is missing here may be in one of them." : "")
    + (cuts.length ? ` Of ${and(cuts.map(from))} only ${cuts[0].cut} lines were read; what is missing here may be among the others.` : "");

  /** A small part of a lump sum whose price another paper has (one screen of "furniture and equipment"): no other price. */
  const bit = (p: Part) => p.ns.every((n) => has.has(n) && line(n).q <= 1) && sumOf(p) * 2 < T(p.ns);
  const listed = (papers: Paper[], among: Paper[], { parts, gives, places }: View) => papers.map((x) => { const k = among.indexOf(x), y = places[k], yes = k < 0 ? [] : sorted(gives[k]), left = k < 0 ? [] : sorted(parts[k].flatMap((p) => p.ns)).filter((n) => !gives[k].has(n)), some = left.filter((n) => begun.some((d) => d.x === x && d.ns.includes(n)) || parts[k].every((p) => !p.ns.includes(n) || bit(p))), no = left.filter((n) => !some.includes(n)), over = beyond(x);
    return desc(x) + (x.times > 1 ? ", attached more than once" : "") + (k < 0 ? " — in another currency than the cost table" : y ? ` — ${y.net ? `${PKR(x.net)} before tax ` : ""}${!x.total ? "gives the price of" : y.whole && !y.exact ? "is close to" : "matches"} ${y.text}`
      : yes.length || some.length || no.length ? ` — ${[yes.length ? `gives the price of cost line${s(yes.length)} ${span(yes)}` : "", some.length ? `has items of cost line${s(some.length)} ${span(some)}` : "", no.length ? `another price or quantity than cost line${s(no.length)} ${span(no)}` : "", over].filter(Boolean).join("; ")}`
      : x.items.length && !parts[k].length ? " — none of its items was found in the cost table" : x.total ? " — its total is not in the cost table" : ""); });
  const list = quotes.length ? listed(quotes, same, mine) : listed([...others, ...beside.filter((x) => !isSame(x))], others, other);
  const items_ = (xs: string[] = []) => quotes.length > 1 || quotes[0]?.times > 1 || xs.length ? { items: [...list, ...xs] } : {};
  const answer = (status: "pass" | "info" | "warn", detail: string, more: Partial<QuoteResult> = {}): QuoteResult => ({ status, detail: detail.trim(), ...more });
  /** For the requester, who sees no list: the twelve that are about most, and the numbers of the others. */
  const most = (xs: Differ[]) => { const big = [...xs].sort((a, b) => b.gap - a.gap).slice(0, 12), small = xs.filter((x) => !big.includes(x)); return `line${s(count(xs))} ${xs.filter((x) => big.includes(x)).map((x) => x.short).join("; ")}${small.length ? `, and on ${lines_(small)}` : ""}`; };
  const differing = [onlyNumber.length ? `The number of pieces differs on ${most(onlyNumber)}; the price of one piece is the same (within 1%).` : "", price.length ? `The price or quantity differs on ${most(price)}.` : "", unlike.length ? `Another item is quoted on line${s(unlike.length)} ${unlike.slice(0, 12).map((x) => `${x.n} (${x.words})`).join("; ")}.` : ""];

  /** What the requester should settle beside the differences: the tax, a total that is not clear, a vendor who asks less. */
  const also = [untaxed.length || bare.length ? `${untaxed.length ? ` Line${s(untaxed.length)} ${nums(untaxed)} ${untaxed.length === 1 ? "has" : "have"} the price before tax.` : ` ${bareText}.`} Please add the tax to the cost table, or confirm that none is due.` : "",
    ...torn.map(({ x, t }) => ` ${from(x)[0].toUpperCase()}${from(x).slice(1)} is not clear about its total (${t}). Please let the vendor confirm it.`), lessText ? ` ${lessText} Please give the reason for the choice of vendor.` : ""].join("");

  // No quotation at all.
  if (!quotes.length) {
    // Of other papers: the one that has the whole cost, or what they say about the cost lines, or that they say nothing about it.
    const w = other.places.findIndex((y) => y?.whole), backed = w >= 0 || (costed.length > 0 && inOther.length === costed.length), empty = quotations.filter((q, i) => q.readable !== false && !papers[i]);
    const tell = (x: Paper) => { const k = others.indexOf(x), what = `${x.sheet ? "The comparative statement" : "Another paper"}${x.what ? ` (${x.what})` : ""}`;
      return k >= 0 && x.items.length && !other.parts[k].length && !other.places[k] ? ` ${what}, ${name(x)}, has prices, but for other things than the cost table.` : ` ${what}, ${desc(x, k >= 0 && other.places[k]?.net)}, ${k < 0 ? "is in another currency than the cost table" : other.places[k]?.whole ? `matches ${other.places[k]!.text}` : "does not match the cost table"}.`; };
    const found = w < 0 && (inOther.length || differs.length) ? notes() : (w < 0 ? beside.slice(0, 2) : [others[w]]).map(tell).join("");
    const nothing = empty.length && !lost.length ? ` ${empty.length === 1 ? `The file under “${file(empty[0]) || "Quotations"}”${norm(empty[0].what) ? ` (${clip(norm(empty[0].what), 60)})` : ""} shows` : `${empty.length} files show`} no price.` : "";
    return answer(backed ? "info" : "warn", (lost.length ? `The attached quotation file could not be read (${lost.join(", ")}).` : files.length && files.every((f, i) => BOQ_RE.test(f.title) || own.has(i + 1)) && files.length > own.size ? "Only a BOQ is attached, and no price could be read from it." : `No vendor quotation was found in the attached files.${nothing}`) + found,
      { ...(w < 0 && (beside.length > 1 || differs.length) ? { items: [...list, ...extras] } : {}), ...(backed ? {} : { comment: `Quotations: Please attach ${lost.length ? `a readable copy of ${lost.join(", ")}` : "the vendor quotations on which the cost table is based"}.${differs.length ? ` ${differing.filter(Boolean).join(" ")} Please correct it or explain the difference.` : ""}${also}` }) });
  }
  if (!same.length) return answer("info", `The cost table is in ${cur}, the quotation${s(quotes.length)} in ${[...new Set(quotes.map((x) => x.currency.toUpperCase()))].join(" and ")}; compare them by hand.`, { items: list });

  // One quotation for the whole cost.
  const remarks = bare.length || unlike.length || old.length || onTop.length || torn.length || nameless.length || cheaper.length ? notes() : "";
  if (main) {
    const x = main, y = places[w]!, mine = sorted(parts[w].flatMap((p) => p.ns)), full = (k: number, ns: number[]) => ns.every((n) => parts[k].some((p) => { const need = add(p.ns.map((m) => line(m).q)); return p.ns.includes(n) && (p.whole || need <= 1 || (oneOf(p)?.qty ?? Math.min(...p.ls.map((l) => l.qty))) >= need); }));
    // A lower offer: another firm, the same things in the same number (or, without lines, near the same amount), less in total even with a tax that it does not include.
    const lower = y.net ? undefined : same.filter((o, k) => k !== w && !places[k] && !o.boq && !x.boq && !sameFirm(o, x) && o.total > 0 && o.total * (o.taxed === false && x.taxed !== false ? 1.18 : 1) < x.total * (1 - TOL)
      && (o.items.length ? mine.length > 0 && full(k, mine) : !o.of.length && o.total > x.total * 0.7)).sort((a, b) => a.total - b.total)[0];
    if (lower) return answer("warn", `The cost table follows ${desc(x)}, but a lower quotation was attached — ${desc(lower)}.`, { items: list,
      comment: `Quotations: The cost follows ${name(x)}'s quotation, but ${name(lower)} quoted lower (${PKR(lower.total)}). Please justify the choice of vendor.` });
    if (!y.exact && differs.length) return answer("info", `${desc(x, y.net)} is close to ${y.text}, but not the same.${notes()}`, items_(extras));
    // The totals are the same, but for other things: a cost line that the paper does not have, and an item that the cost table does not have.
    const off = x.complete && mine.length ? costed.filter((it) => !mine.includes(it.n) && !x.blank.includes(it.n) && !same.some((_, k) => k !== w && parts[k].some((p) => p.ns.includes(it.n)))) : [], loose = off.length ? beyond(x) : "";
    return answer((y.net && !taxLine) || loose || remarks ? "info" : "pass", `${desc(x, y.net)} matches ${y.text}.${y.net && !taxLine ? ` The tax of ${PKR(x.total - x.net)} that the quotation adds is not in the cost table.` : ""}${loose ? ` But it has no item for cost line${s(off.length)} ${off.slice(0, 6).map(name_).join("; ")}, and ${loose}.` : ""}${remarks}`, items_(extras));
  }
  // Several that make up the whole cost (one vendor per group of items), none for the same lines as another.
  const sets = same.map((_, k) => sorted(parts[k].flatMap((p) => p.ns))), apart = sets.every((a, i) => sets.every((b, j) => i >= j || !a.some((n) => b.includes(n)))), sum = add(same.map((x) => x.total)), summed = apart && same.every((x) => x.total), nBoq = same.filter((x) => x.boq).length;
  const made = !many || !summed ? "" : close(sum, grand) ? `the grand total ${PKR(grand)}` : contingency > 0 && close(sum, less) ? `the grand total less contingency (${PKR(less)})` : "", kinds = and([[same.length - nBoq, "quotation"], [nBoq, "BOQ"]].flatMap(([n, what]) => n ? [`the ${n === 1 ? what : `${n} ${what}s`}`] : []));
  if (made && !differs.length) return answer(remarks ? "info" : "pass", `The ${kinds.slice(4)} add up to ${PKR(sum)}, which matches ${made}.${remarks}`, { items: [...list, ...extras] });

  // A total that is, in the paper's own words, for as many pieces as the cost table takes it times.
  const two = [...has.entries()].find(([, a]) => a.twice);
  if (two) { const [n, a] = two, x = same[a.k]; return answer("warn", `Cost line ${n} (${PKR(line(n).t)}) is ${a.twice} times the total of ${desc(x)}. In its own words this total is already for ${a.twice}: please let the vendor confirm whether it is for one or for ${a.twice}. If it is for ${a.twice}, the cost is counted ${a.twice === 2 ? "twice" : `${a.twice} times`}.${notes()}`, { ...items_(extras),
    comment: `Quotations: The total of ${PKR(x.total)} is given as “${x.label.split(";")[0].trim()}”, and cost line ${n} has ${a.twice} times this amount (${PKR(line(n).t)}). Please confirm with the vendor whether the total is for one or for ${a.twice}, and correct the cost if needed.` }); }

  // "3 of 4 cost lines have their quoted price": from a quotation, from the BOQ, or from both. What was not counted is said.
  const beside_ = (what: string, is: (d: string) => boolean) => items.some((it) => it.charge && it.t > 0 && !has.has(it.n) && is(it.d)) ? [what] : [];
  const not = and([...beside_("tax", isTax), ...beside_("charges", (d) => !isTax(d) && !isContingency(d)), ...beside_("contingency", isContingency)]), within = `(within 1%${not ? `; ${not} not counted` : ""})`, onBoq = nBoq === 1 ? "the BOQ" : "the BOQs";
  const priced = (one: boolean) => `${one ? "has its" : "have their"} ${!byBoq.length ? `quoted price ${within}` : byBoq.length === fit ? `price on ${one && nBoq > 1 ? "one of " : ""}${onBoq} ${within}` : `price on the attached papers ${within}, cost line${s(byBoq.length)} ${nums(byBoq)} only on ${onBoq}`}`;
  const placed = places.every(Boolean), lead = !placed ? "" : many ? `Each of ${kinds} is in the cost table.` : same[0].total ? `${desc(same[0], places[0]!.net)} matches ${places[0]!.text}.` : `${name(same[0])} gives the price of ${places[0]!.text}.`;
  // What was quoted in all, where that is not plain from the sentence.
  const over = many || !(same[0].total || same[0].boq) ? "" : beyond(same[0]), comes = summed ? ` ${many ? `Together ${kinds} come` : `The ${same[0].boq ? "BOQ" : "quotation"} comes`} to ${PKR(sum)}, ${made ? `which matches ${made}` : `the cost table to ${PKR(grand)}`}${over ? `; ${over}` : ""}.` : "";
  if (fit === costed.length && costed.length) {
    const plain = !!lead && !many, how = plain ? lead : `${costed.length === 1 ? "The" : "Every"} cost line ${priced(true)}.`, last = plain || many ? "" : comes || (over ? ` ${over[0].toUpperCase()}${over.slice(1)}.` : "");
    return answer(untaxed.length || differs.length || remarks ? "info" : "pass", how + notes() + last, items_(extras));
  }
  // A quotation above the cost table by exactly one item that the cost table does not have.
  const extra = !many && same[0].total > grand ? same[0].items.find((l) => !l.of.length && rupee(l.amt, same[0].total - grand)) : undefined;
  const above = extra ? ` The quotation is ${PKR(same[0].total - grand)} above the cost table, exactly its item “${clip(extra.d)}”, which was not found in the cost table.` : made || differs.length > 3 || (begun.length && !fit) ? comes : "";
  const start = fit ? `${lead ? `${lead} ` : ""}${fit} of ${costed.length} cost lines ${priced(fit === 1)}.`
    : allNumber ? `The price of one piece is as quoted (within 1%), but not the number of pieces${differs.length > 3 ? ` on ${count(differs)} cost lines (see the list)` : ""}.`
    : begun.length ? ""      // it may match after all
    : `No ${boqs ? "BOQ" : "quotation"} matches the grand total ${PKR(grand)}${contingency > 0 ? `, the total less contingency (${money(less)})` : ""} or a cost line (within 1%).${same.every((x) => x.items.length && x.items.every((l) => !l.of.length) && !x.of.length) ? " None of the quoted items was found in the cost table." : ""}`;
  // A note when little is different and most of the cost has its quotation; else a point, with what the requester should do.
  const small = add(differs.map((x) => x.gap)) <= grand * TOL, mostly = T(open.map((it) => it.n)) * 2 <= T(costed.map((it) => it.n));
  // Nothing is called missing while there is a file or a part of a list that was not read.
  const partly = unread || cuts.length > 0, lacks = (fit > 0 || differs.length > 0) && !partly && !lost.length ? none : [];
  if ((small && mostly && seen.size) || (partly && !lost.length && !differs.length)) return answer("info", start + notes(!fit && allNumber) + above, items_(extras));
  const asks = [...differing, lacks.length ? `No quotation was found for line${s(lacks.length)} ${nums(lacks)}.` : "", blank.length ? `Line${s(blank.length)} ${nums(blank)} ${blank.length === 1 ? "is" : "are"} quoted without a price.` : "", lost.length ? shut : ""].filter(Boolean);
  const please = [onlyNumber.length ? "confirm the number of pieces" : "", price.length ? `align the cost table with the ${boqs ? "BOQ" : "quotation"}${s(same.length)}` : "", lacks.length || blank.length ? "attach what is missing" : "", lost.length ? `attach a readable copy of ${lost.join(", ")}` : ""].filter(Boolean);
  return answer("warn", start + notes(!fit && allNumber) + above, { items: [...list, ...extras], comment: asks.length ? `Quotations: ${asks.join(" ")} Please ${please.join(", ")}${differs.length ? " or explain the difference" : ""}.${also}`
    : `Quotations: The attached quotation${s(same.length)} (${same.slice(0, 12).map((x) => `${name(x)}: ${x.total ? PKR(x.total) : "prices without a total"}`).join("; ")}) match${many ? "" : "es"} neither the grand total ${PKR(grand)} nor a line of the cost table. Please attach the quotations on which the cost table is based, or explain the difference.` });
}
