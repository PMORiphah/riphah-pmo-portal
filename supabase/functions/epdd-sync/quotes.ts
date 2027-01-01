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
      another price or quantity, or no quotation.
   3  One result.

   What Claude read is stored beside the result (Check.read). After a change here,
   raise RULES: the stored readings are compared again, without asking Claude.
   scripts/check/quotes.ts holds the situations of real papers with invented items.
   ───────────────────────────────────────────────────────────────────────────── */

import type { Check } from "./review.ts";
import { fmt, norm } from "./say.ts";

type Row = Record<string, unknown>;
export type QuoteResult = Pick<Check, "status" | "detail" | "items" | "comment">;
/** What Claude read: the papers, and the cost lines that are no item but a charge (tax, delivery, installation). */
export type Reading = { quotations: Row[]; charge_lines: number[] };
/** A line of the cost table. `charge`: no quotation has to show it. */
type Cost = { n: number; d: string; q: number; u: number; t: number; charge: boolean };
/** A priced line of a paper. `of`: the cost lines that stand for this item. */
type Item = { d: string; qty: number; amt: number; of: number[] };
/** `total`: 0 when none is printed. `net`: before tax, when printed. `of`: the cost lines the whole paper is for. `scale`: what its lines are multiplied with to
 *  come to its total (tax, discount). `complete`: every line was read. `times`: in how many files it stands. */
type Paper = { vendor: string; boq: boolean; offer: boolean; currency: string; total: number; net: number; label: string; taxed: unknown; of: number[]; items: Item[]; scale: number; complete: boolean; times: number };
/** What one paper says about one cost line, or about several that it gives together. `whole`: by its total. */
type Part = { k: number; ns: number[]; ls: Item[]; whole?: true };
/** That an amount stands in the cost table: in words where it is not plain, `net`: without the tax. */
type Found = { text?: string; net?: boolean; twice?: number };
type Place = { text: string; lines: number[]; whole?: boolean; exact?: boolean; net?: boolean };

export const RULES = 2;
export const BOQ_RE = /\bBOQ\b|bill of quantit/i;
export const MAX_LINES = 40;                                         // priced lines asked for per paper
const TOL = 0.01;                                                    // 1% between a quotation and the cost table
const isRate = (f: number) => [1.05, 1.1, 1.13, 1.15, 1.16, 1.17, 1.18].some((r) => Math.abs(f - r) < 0.002);      // sales taxes of Pakistan and its provinces
const MONTHLY = /\b(per|a|each|every) month\b|\/ ?(month|mo)\b|\bmonthly\b/i;      // a price by the month; "12 months warranty" is none
/** "Contingency Cost", "10% Contingency", "Contigency", "Cntiengency" */
export const isContingency = (d: string) => /^.{0,25}\bc[a-z]{0,3}t[a-z]{0,5}g[a-z]{0,3}n[ct]/i.test(d.trim());

const rupee = (x: number, target: number, by = 1) => target > 0 && x > 0 && Math.abs(x - target) <= by;
const close = (x: number, target: number) => isFinite(target) && target > 0 && x > 0 && Math.abs(x - target) <= Math.max(1, target * TOL);
/** Does a text name this number? "Sofa set, 7 seater", "2x lifts", "two lifts" */
const says = (d: string, k: number) => new RegExp(`(?<![\\d.,])0*${k}(?!\\d|[.,]\\d)|\\b${["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][k] || "—"}\\b`, "i").test(d);
/** 184,990 is hardly the price of two things; 5,000 is. */
const odd = (x: number) => Math.round(x) % 100 !== 0;
const money = (n: number) => Math.abs(n - Math.round(n)) < 0.005 ? fmt(Math.round(n)) : n.toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const s = (n: number) => n === 1 ? "" : "s";
const clip = (x: string, n = 50) => x.length > n ? x.slice(0, n).replace(/\s+\S*$/, "") + "…" : x;
const sorted = (ns: Iterable<number>) => [...new Set(ns)].sort((a, b) => a - b);
const add = (ns: number[]) => ns.reduce((a, x) => a + x, 0);
/** "Rs.", "Pak Rs", "Rupees" and "PKR" are one. */
const code = (c: string) => { const x = c.toUpperCase().replace(/[^A-Z$₨]/g, ""); return /^(PAK(ISTANI?)?)?(RS|PKR|RUPEES?|₨)$/.test(x) ? "PKR" : /^(US)?(\$|DOLLARS?)$/.test(x) ? "USD" : x; };
const firm = (x: Paper) => x.vendor.toLowerCase().replace(/[^a-z0-9]/g, ""), sameFirm = (a: Paper, b: Paper) => !firm(a) || !firm(b) || firm(a).startsWith(firm(b)) || firm(b).startsWith(firm(a));
const each = (l: Item) => l.amt / (l.qty || 1);
/** Several lines at one price are one item ("lab 1", "lab 2"), and the same number of each is a set (computer, screen, keyboard) where the cost line counts
 *  `sets`; otherwise nothing is said of a number. */
const asOne = (ls: Item[], sets: boolean) => ls.every((l) => Math.abs(each(l) - each(ls[0])) < 0.006) ? { qty: add(ls.map((l) => l.qty || 1)), u: each(ls[0]) }
  : sets && ls.every((l) => l.qty > 1 && l.qty === ls[0].qty) ? { qty: ls[0].qty, u: add(ls.map(each)) } : null;

// ── 1  The papers ────────────────────────────────────────────────────────────
function readPaper(q: Row, title: string, numbers: (v: unknown) => number[]): Paper | null {
  const items = ((q.lines as Row[]) || []).map((l) => ({ d: norm(l?.description), qty: Number(l?.qty) || 0, amt: Number(l?.amount) || 0, of: numbers(l?.cost_lines) })).filter((l) => l.amt > 0);
  const total = Math.max(0, Number(q.total) || 0), before = Number(q.total_before_tax), sum = add(items.map((l) => l.amt)), f = total && sum ? total / sum : 1, all = items.length < MAX_LINES;
  if (q.readable === false || !(total || items.length)) return null;
  const net = before < total && before > total * 0.7 ? before : 0, tax = f > 1.01 && ((net > 0 && close(sum, net)) || isRate(f));
  return { vendor: clip(norm(q.vendor).replace(/[\s,;:|/–-]*\[removed\]/g, ""), 60), boq: q.kind === "boq" || BOQ_RE.test(title), offer: !(q.kind === "comparison" || q.kind === "other") || BOQ_RE.test(title), currency: norm(q.currency), total, net, taxed: q.tax_included,
    label: total ? norm(q.total_label).replace(/[:\s]+$/, "") : "", of: numbers(q.total_is_for), items, times: 1,
    scale: all && (tax || (f < 0.99 && f > 0.5)) ? f : 1, complete: all && items.length > 0 && (!total || tax || total <= sum * (1 + TOL)) };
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
  if (x.total && x.of.length && parts.every((p) => p.ns.every((n) => x.of.includes(n)))) parts.unshift({ k, ns: x.of, ls: [{ d: "", qty: 1, amt: x.total, of: x.of }], whole: true });
  return parts;
}

/** The result for the check "Quotations match the cost table". `files`: in the order in which Claude got them. `unread`: there are quotation files that nobody read. */
export function compareQuotations(p: { items: Row[]; grand: number; currency: string }, read: Reading, files: { title: string }[], unread = false): QuoteResult {
  const cur = p.currency, grand = p.grand, file = (q: Row) => String(files[Number(q.file_number) - 1]?.title ?? ""), quotations = (read.quotations || []).filter(Boolean);
  const PKR = (n: number) => `${cur} ${money(n)}`, pieces = (q: number, u: number) => q > 1 ? `${fmt(q)} × ${PKR(u)}` : PKR(u);

  // The cost table. A charge needs no quotation, unless it is a large part of the cost.
  const charge = new Set((read.charge_lines || []).map(Number)), isTax = (d: string) => /\b(tax(es)?|g\.?s\.?t|p\.?s\.?t|vat)\b/i.test(d);
  const items: Cost[] = p.items.map((it, i) => { const d = norm(it.description), t = Number(it.total) || 0, q = Number(it.qty) || 0;
    return { n: i + 1, d, t, q, u: Number(it.unit_cost) || (q > 0 ? t / q : t), charge: isContingency(d) || (charge.has(i + 1) && t <= grand * 0.3) }; });
  const costed = items.filter((it) => !it.charge && it.t > 0), contingency = add(items.filter((it) => isContingency(it.d)).map((it) => it.t)), less = grand - contingency;
  const line = (n: number) => items[n - 1], T = (ns: number[]) => add(ns.map((n) => line(n).t)), label = (ns: number[]) => `Line${s(ns.length)} ${ns.join(", ")} (${clip(line(ns[0]).d) || "no description"})`;
  // The tax as a line of its own: its rate, on the items alone or with the other charges.
  const tax = add(items.filter((it) => it.charge && isTax(it.d)).map((it) => it.t)), rates = [T(costed.map((it) => it.n)), less - tax].map((x) => 1 + tax / x), taxes = tax > 0 && less > tax ? [1, rates.find(isRate) ?? rates[0]] : [1];
  const numbers = (v: unknown) => sorted((Array.isArray(v) ? v : []).map(Number).filter((n) => line(n)?.t > 0));

  const all = quotations.map((q) => readPaper(q, file(q), numbers)).filter((x): x is Paper => !!x), lost = quotations.filter((q) => q.readable === false).map((q) => file(q) || `file ${q.file_number}`);
  const isSame = (x: Paper) => !code(x.currency) || code(x.currency) === code(cur), quotes = once(all.filter((x) => x.offer)), same = quotes.filter(isSame), many = same.length > 1;
  const others = once(all.filter((x) => !x.offer && isSame(x)));      // comparative statements, estimates
  const name = (x: Paper) => x.vendor || (x.boq ? "BOQ" : "vendor not named"), from = (x: Paper) => `the ${x.boq ? "BOQ" : "quotation"}${many && x.vendor ? ` of ${x.vendor}` : ""}`;
  const desc = (x: Paper, net = false) => !x.total ? `${name(x)}: prices without a total` : net ? `${name(x)}: ${PKR(x.net)} before tax (${money(x.total)} with tax)` : `${name(x)}: ${x.currency || cur} ${money(x.total)}${x.label ? ` (${clip(x.label, 60)})` : ""}`;

  // ── 2  Where does each amount belong? ──────────────────────────────────────
  // parts, gives, places: of each paper, what it says, the cost lines whose price it gives, and where its total belongs. has: of each cost line, the paper with its price.
  type View = { parts: Part[][]; gives: Set<number>[]; places: (Place | null)[]; has: Map<number, Found & { k: number }> };
  const view = (papers: Paper[]): View => {
    /** What an amount may be multiplied with: its paper's tax or discount; `net` when it is in the cost table only without the tax. */
    const scales = (p: Part): [number, boolean][] => { const x = papers[p.k], f = x.net ? x.total / x.net : 1;
      return p.whole ? [[1, false], ...(x.net ? [[1 / f, true] as [number, boolean]] : [])] : x.scale > 1 ? [[x.scale, false], [1, true]] : x.scale < 1 ? [[x.scale, false], [1, false]] : [[1, false], ...(x.complete || !x.net ? [] : [[f, false] as [number, boolean]])]; };
    const agree = (p: Part): Found | null => {
      const cs = p.ns.map(line), c = cs[0], sum = add(p.ls.map((l) => l.amt)), one = p.ls.every((l) => l.qty <= 1), u = cs.every((x) => Math.abs(x.u - c.u) < 0.5) ? c.u : 0;
      for (const [f, net] of scales(p)) for (const g of taxes) if (close(sum * f, T(p.ns) * g) || (one && u && close(sum * f, u * g))) return { net };
      if (p.ns.length > 1) return null;
      // A subscription is quoted by the month and costed by the year: 12 months, with what is paid once.
      for (const l of p.ls) if (MONTHLY.test(l.d) || MONTHLY.test(c.d)) for (const t of [c.t, c.u]) if (close(12 * l.amt + sum - l.amt, t))
        return { text: `cost line ${c.n} (12 months at ${PKR(l.amt)}${sum > l.amt ? ` + ${money(sum - l.amt)} once` : ""} = ${PKR(t)})` };
      // One sum for several pieces, to the rupee, where the cost line says so ("sofa set, 7 seats"). The paper's own words may say that its total is for all of them.
      const k = Math.round(c.t / sum), all = Number(/\bfor (?:the )?0*(\d{1,2})\b/i.exec(papers[p.k].label)?.[1]) === k;
      return c.q <= 1 && k >= 2 && k <= 20 && rupee(k * sum, c.t, k) && (all || says(c.d, k)) ? { text: `cost line ${c.n} as ${k} × the quotation (${PKR(c.t)})`, ...(all ? { twice: k } : {}) } : null;
    };
    /** One of several quoted lines is the cost line by itself (one of two models that were offered). Not where one item is split over several cost lines: that is
     *  compared as a whole. */
    const alone = (p: Part, c: Cost) => (p.ns.length === 1 || p.ns.some((n) => Math.abs(line(n).u - c.u) > 0.5)) && p.ls.some((l) => { const same = l.qty <= 1 || l.qty === c.q;
      return l.of.includes(c.n) && scales(p).some(([f]) => taxes.some((g) => ((same || c.q <= 1) && close(l.amt * f, c.t * g)) || (same && close(each(l) * f, c.u * g)))); });
    const parts = papers.map(partsOf), gives = papers.map(() => new Set<number>()), has: View["has"] = new Map();
    const put = (ns: number[], k: number, a: Found) => { for (const n of ns) { gives[k].add(n); if (!has.has(n) || (has.get(n)!.net && !a.net)) has.set(n, { ...a, k }); } };
    for (const p of parts.flat()) { const a = agree(p); if (a) put(p.ns, p.k, a); else for (const n of p.ns) if (alone(p, line(n))) put([n], p.k, {}); }
    const places = papers.map((x, k): Place | null => {
      const set = sorted(parts[k].flatMap((p) => p.ns)), c = line(set[0]), all = set.every((n) => gives[k].has(n)) && x.items.every((l) => l.of.length), amounts: [number, boolean][] = x.total ? [[x.total, false], ...(x.net ? [[x.net, true] as [number, boolean]] : [])] : [];
      const whole = (is: typeof rupee): Place | undefined => { for (const [a, net] of amounts) {
        if (is(a, grand)) return { text: `the grand total ${PKR(grand)}`, lines: costed.map((it) => it.n), whole: true, exact: is === rupee, net };
        if (contingency > 0 && is(a, less)) return { text: `the grand total less contingency (${PKR(grand)} − ${money(contingency)} = ${money(less)})`, lines: costed.map((it) => it.n), whole: true, exact: is === rupee, net }; } };
      const own = (): Place | undefined => { for (const [a, net] of amounts) if (set.length) {
        if (rupee(a, T(set), set.length) || (all && close(a, T(set)))) return { text: set.length > 1 ? `cost lines ${set.join(", ")} together` : `cost line ${c.n} (${PKR(c.t)})`, lines: set, exact: set.length === 1 || rupee(a, T(set), set.length), net };
        if (set.length === 1 && c.q > 1 && close(a, c.u) && parts[k].every((p) => p.ls.every((l) => l.qty <= 1))) return { text: `the unit cost of cost line ${c.n} (${fmt(c.q)} × ${PKR(c.u)})`, lines: set, exact: true, net }; } };
      const said = (): Place | undefined => { const p = parts[k].find((p) => p.whole) ?? (parts[k].length === 1 && all ? parts[k][0] : null), a = p && agree(p); return a?.text ? { text: a.text, lines: p!.ns, exact: true } : undefined; };
      const alike = (): Place | undefined => { for (const [a, net] of set.length ? [] : amounts) { const it = odd(a) && costed.find((x) => rupee(a, x.t)); if (it) return { text: `cost line ${it.n} (${PKR(it.t)})`, lines: [it.n], exact: true, net }; } };
      // A total that is only near the whole cost must be for the whole: no cost line that is not on the paper; where not every line was read, at least half of the cost.
      const most = !set.length || (x.complete ? costed.every((it) => set.includes(it.n)) : T(set) * 2 >= T(costed.map((it) => it.n)));
      return whole(rupee) ?? own() ?? (most ? whole(close) : undefined) ?? said() ?? alike() ?? null;
    });
    places.forEach((x, k) => { if (x?.exact) put(x.lines, k, { net: x.net }); });
    // Several papers for one sum: of one firm, or of several to the rupee. Offers of several firms for the same pieces are never added up.
    for (const c of items) if (!has.has(c.n)) {
      const ps = parts.flat().filter((p) => p.ns.length === 1 && p.ns[0] === c.n && !parts[p.k].some((o) => o !== p && o.whole)), sum = add(ps.map((p) => add(p.ls.map((l) => l.amt)) * papers[p.k].scale));
      if (ps.length > 1 && (ps.every((p) => firm(papers[p.k]) && sameFirm(papers[p.k], papers[ps[0].k])) ? close(sum, c.t) : c.q <= 1 && rupee(sum, c.t, ps.length))) for (const p of ps) { put([c.n], p.k, {});
        places[p.k] ??= { text: `cost line ${c.n} (${PKR(c.t)}) together with ${ps.length === 2 ? "one other quotation" : `${ps.length - 1} other quotations`}`, lines: [c.n], exact: true }; }
    }
    return { parts, gives, places, has };
  };
  const { parts, gives, places, has } = view(same), other = view(others);

  /** Another price or quantity: what the nearest paper has, beside the cost table. Several items are added up only where the paper's own total does so: they may
   *  be models to choose from. */
  const sums = (p: Part) => !!p.whole || p.ls.length === 1 || (same[p.k].total > 0 && same[p.k].complete), sumOf = (p: Part) => add(p.ls.map((l) => l.amt)), ln = (a: number, b: number) => Math.abs(Math.log(a / b));
  const oneOf = (p: Part) => asOne(p.ls, p.ns.some((n) => line(n).q > 1));
  const off = (p: Part, amt: number, u: number) => Math.min(ln(amt * (p.whole ? 1 : same[p.k].scale), T(p.ns)), u ? ln(u, line(p.ns[0]).u) : 9);
  const nearest = (p: Part) => [...p.ls].sort((a, b) => off(p, a.amt, each(a)) - off(p, b.amt, each(b)))[0];
  const far = (p: Part) => sums(p) ? off(p, sumOf(p), oneOf(p)?.u ?? 0) : off(p, nearest(p).amt, each(nearest(p)));
  // Of a paper that is for certain cost lines its items say more than its total, unless they are not all there.
  const tells = (p: Part, n: number) => { const o = parts[p.k].some((o) => o.ns.includes(n) && !!o.whole !== !!p.whole); return !o || !!p.whole !== same[p.k].complete; };
  const differ = new Map<Part, number[]>();
  for (const it of items) if (it.t > 0 && !has.has(it.n)) { const p = parts.flat().filter((p) => p.ns.includes(it.n) && tells(p, it.n)).sort((a, b) => far(a) - far(b))[0]; if (p) differ.set(p, [...(differ.get(p) ?? []), it.n]); }
  const quoted = (p: Part, short = false) => {
    const x = same[p.k], note = p.whole ? "" : x.scale > 1 ? " before tax" : x.scale < 1 ? " before the discount" : "", one = (l: Item) => `${short ? "" : `“${clip(l.d)}”, `}${pieces(l.qty, each(l))}`, n = p.ls.length, o = oneOf(p);
    if (p.whole) return PKR(x.total);
    if (n > 1 && sums(p)) return `${short ? "" : n > 3 ? `${n} items, ` : `${p.ls.map(one).join(" and ")}, `}${short && o ? "" : "together "}${o ? pieces(o.qty, o.u) : PKR(sumOf(p))}${note}`;
    return (n > 3 ? `${short ? "" : `${n} items, `}the nearest ${one(nearest(p))}` : p.ls.map(one).join(" and ")) + note; };
  const table = (ns: number[]) => { const c = ns.map(line), q = add(c.map((x) => x.q)); return ns.length === 1 ? pieces(c[0].q, c[0].u) : c.every((x) => Math.abs(x.u - c[0].u) < 0.5) ? `${pieces(q, c[0].u)} in all` : `${PKR(T(ns))} in all`; };
  const differs = [...differ].sort((a, b) => a[1][0] - b[1][0]).map(([p, ns]) => ({ ns, k: p.k, gap: Math.abs((sums(p) ? sumOf(p) : nearest(p).amt) * (p.whole ? 1 : same[p.k].scale) - T(p.ns)),
    text: `${label(p.ns)}: ${from(same[p.k])} ${p.whole ? "comes to" : "has"} ${quoted(p)}; the cost table has ${table(p.ns)}.`, short: `${p.ns.join(" and ")} (quoted ${quoted(p, true)}, in the cost table ${table(p.ns)})` }));

  // Cost lines without a quotation in this currency. "No quoted item was found": Claude looked, and found none.
  const seen = new Set([...has.keys(), ...differs.flatMap((x) => x.ns)]), rest = costed.filter((it) => !seen.has(it.n));
  const abroad = quotes.filter((x) => !isSame(x)), foreign = rest.filter((it) => abroad.some((x) => x.of.includes(it.n) || x.items.some((l) => l.of.includes(it.n))));
  const inOther = rest.filter((it) => !foreign.includes(it) && other.has.has(it.n)), open = rest.filter((it) => !foreign.includes(it) && !inOther.includes(it));
  const fit = costed.filter((it) => has.has(it.n)).length, untaxed = taxes.length > 1 ? [] : costed.filter((it) => has.get(it.n)?.net);

  // ── 3  One result ──────────────────────────────────────────────────────────
  const top = [...open].sort((a, b) => b.t - a.t).slice(0, 6).sort((a, b) => a.n - b.n), more = open.filter((it) => !top.includes(it)), nums = (xs: Cost[]) => xs.map((x) => x.n).join(", ");      // the largest ones are named
  const extras = differs.length > 3 ? differs.map((x) => x.text) : [];
  const notes = (extras.length ? ` ${extras.length} lines differ in price or quantity (see the list).` : differs.map((x) => ` ${x.text}`).join(""))
    + (untaxed.length ? ` Cost line${s(untaxed.length)} ${nums(untaxed)} ${untaxed.length === 1 ? "has" : "have"} the price before tax; the tax is not in the cost table.` : "")
    + (inOther.length ? ` Cost line${s(inOther.length)} ${nums(inOther)} ${inOther.length === 1 ? "has its" : "have their"} price from another paper (${[...new Set(inOther.map((it) => name(others[other.has.get(it.n)!.k])))].slice(0, 2).join(", ")}), not from a quotation.` : "")
    + (foreign.length ? ` Cost line${s(foreign.length)} ${nums(foreign)} ${foreign.length === 1 ? "is" : "are"} quoted in ${[...new Set(abroad.map((x) => x.currency.toUpperCase()))].join(" and ")}; compare by hand.` : "")
    + (open.length && (fit || differs.length || same.some((x) => x.items.some((l) => l.of.length))) ? ` No quoted item was found for cost line${s(open.length)} ${top.map((it) => `${it.n} (${clip(it.d) || "no description"}, ${pieces(it.q, it.u)})`).join("; ")}${more.length ? ` and ${more.length} more (${PKR(T(more.map((it) => it.n)))} together)` : ""}.` : "")
    + (lost.length ? ` ${lost.length === 1 ? "One file" : `${lost.length} files`} could not be read (${lost.join(", ")}).` : "");

  const list = quotes.map((x) => { const k = same.indexOf(x), y = places[k], yes = k < 0 ? [] : sorted(gives[k]), no = k < 0 ? [] : sorted(parts[k].flatMap((p) => p.ns)).filter((n) => !gives[k].has(n));
    return desc(x) + (x.times > 1 ? `, attached ${x.times === 2 ? "twice" : `${x.times} times`}` : "") + (k < 0 ? " — in another currency than the cost table" : y ? ` — ${y.net ? `${PKR(x.net)} before tax ` : ""}${x.total ? "matches" : "gives the price of"} ${y.text}`
      : yes.length || no.length ? ` — ${yes.length ? `gives the price of cost line${s(yes.length)} ${yes.join(", ")}` : ""}${yes.length && no.length ? "; " : ""}${no.length ? `another price or quantity than cost line${s(no.length)} ${no.join(", ")}` : ""}`
      : x.items.length && !parts[k].length ? " — none of its items was found in the cost table" : x.total ? " — its total is not in the cost table" : ""); });
  const items_ = (xs: string[] = []) => quotes.length > 1 || quotes[0]?.times > 1 || xs.length ? { items: [...list, ...xs] } : {};
  const answer = (status: "pass" | "info" | "warn", detail: string, more: Partial<QuoteResult> = {}): QuoteResult => ({ status, detail: detail.trim(), ...more });

  // No quotation at all.
  if (!quotes.length) {
    const found = others.slice(0, 2).map((x, k) => { const y = other.places[k], ns = sorted(other.gives[k]);
      return ` Another paper, ${desc(x, y?.net)}, ${y ? `matches ${y.text}` : ns.length ? `gives the price of cost line${s(ns.length)} ${ns.join(", ")}` : "does not match the cost table"}.`; }).join("");
    const backed = other.places.some((x) => x?.whole) || (costed.length > 0 && inOther.length === costed.length);
    return answer(backed ? "info" : "warn", (lost.length ? `The attached quotation file could not be read (${lost.join(", ")}).` : files.length && files.every((f) => BOQ_RE.test(f.title)) ? "Only a BOQ is attached, and no price could be read from it." : "No vendor quotation was found in the attached files.") + found,
      backed ? {} : { comment: "Quotations: Please attach readable vendor quotations that show the quoted prices." });
  }
  if (!same.length) return answer("info", `The cost table is in ${cur}, the quotation${s(quotes.length)} in ${[...new Set(quotes.map((x) => x.currency.toUpperCase()))].join(" and ")}; compare them by hand.`, { items: list });

  // One quotation for the whole cost.
  const rank = (y: Place | null) => !y?.whole ? 9 : (y.exact ? 0 : 1) + (y.net ? 2 : 0), w = places.reduce((a, y, k) => rank(y) < rank(places[a]) ? k : a, 0);
  if (places[w]?.whole) {
    const x = same[w], y = places[w]!, mine = sorted(parts[w].flatMap((p) => p.ns)), full = (k: number, ns: number[]) => ns.every((n) => parts[k].some((p) => { const need = add(p.ns.map((m) => line(m).q)); return p.ns.includes(n) && (p.whole || need <= 1 || (oneOf(p)?.qty ?? Math.min(...p.ls.map((l) => l.qty))) >= need); }));
    // A lower offer: another firm, the same things in the same number (or, without lines, near the same amount), less in total even with a tax that it does not include.
    const lower = y.net ? undefined : same.filter((o, k) => k !== w && !places[k] && !o.boq && !x.boq && !sameFirm(o, x) && o.total > 0 && o.total * (o.taxed === false && x.taxed !== false ? 1.18 : 1) < x.total * (1 - TOL)
      && (o.items.length ? mine.length > 0 && full(k, mine) : !o.of.length && o.total > x.total * 0.7)).sort((a, b) => a.total - b.total)[0];
    if (lower) return answer("warn", `The cost table follows ${desc(x)}, but a lower quotation was attached — ${desc(lower)}.`, { items: list,
      comment: `Quotations: The cost follows ${name(x)}'s quotation, but ${name(lower)} quoted lower (${PKR(lower.total)}). Please justify the choice of vendor.` });
    if (!y.exact && differs.length) return answer("info", `${desc(x, y.net)} is close to ${y.text}, but not the same.${notes}`, items_(extras));
    return answer(y.net && taxes.length < 2 ? "info" : "pass", `${desc(x, y.net)} matches ${y.text}.${y.net && taxes.length < 2 ? ` The tax of ${PKR(x.total - x.net)} that the quotation adds is not in the cost table.` : ""}`, items_());
  }
  // Several that make up the whole cost (one vendor per group of items), none for the same lines as another.
  const sets = same.map((_, k) => sorted(parts[k].flatMap((p) => p.ns))), apart = sets.every((a, i) => sets.every((b, j) => i >= j || !a.some((n) => b.includes(n)))), sum = add(same.map((x) => x.total));
  const made = !many || !apart || same.some((x) => !x.total) ? "" : close(sum, grand) ? `the grand total ${PKR(grand)}` : contingency > 0 && close(sum, less) ? `the grand total less contingency (${PKR(less)})` : "";
  if (made && !differs.length) return answer("pass", `The ${same.length} quotations add up to ${PKR(sum)}, which matches ${made}.`, { items: list });

  // A total that is, in the paper's own words, for as many pieces as the cost table takes it times.
  const two = [...has.entries()].find(([, a]) => a.twice);
  if (two) { const [n, a] = two, x = same[a.k]; return answer("warn", `${desc(x)} stands ${a.twice} times in cost line ${n} (${PKR(line(n).t)}), but in its own words this total is already for ${a.twice}. Please check whether the cost is counted ${a.twice === 2 ? "twice" : `${a.twice} times`}.${notes}`, { ...items_(extras),
    comment: `Quotations: The total of ${PKR(x.total)} is given as “${clip(x.label, 60)}”, and cost line ${n} has ${a.twice} times this amount (${PKR(line(n).t)}). Please confirm with the vendor whether the total is for one or for ${a.twice}, and correct the cost if needed.` }); }

  const placed = places.every(Boolean), lead = !placed ? "" : many ? `Each of the ${same.length} quotations is in the cost table.` : same[0].total ? `${desc(same[0], places[0]!.net)} matches ${places[0]!.text}.` : `${name(same[0])} gives the price of ${places[0]!.text}.`;
  if (fit === costed.length && costed.length) {
    const how = lead && !many ? lead : `${costed.length === 1 ? "The" : "Every"} cost line has its quoted price (within 1%).${many || !same[0].total ? "" : ` The quotation comes to ${PKR(same[0].total)}, the cost table to ${PKR(grand)}.`}`;
    return answer(untaxed.length || differs.length ? "info" : "pass", how + notes, items_(extras));
  }
  // A quotation above the cost table by exactly one item that the cost table does not have.
  const extra = !many && same[0].total > grand ? same[0].items.find((l) => !l.of.length && rupee(l.amt, same[0].total - grand)) : undefined;
  const above = extra ? ` The quotation is ${PKR(same[0].total - grand)} above the cost table, exactly its item “${clip(extra.d)}”, which was not found in the cost table.` : "";
  const start = fit ? `${lead ? `${lead} ` : ""}${fit} of ${costed.length} cost lines ${fit === 1 ? "has its" : "have their"} quoted price (within 1%).`
    : `No quotation matches the grand total ${PKR(grand)}${contingency > 0 ? `, the total less contingency (${money(less)})` : ""} or a cost line (within 1%).${same.every((x) => x.items.length && x.items.every((l) => !l.of.length) && !x.of.length) ? " None of the quoted items was found in the cost table." : ""}`;
  // A note when little is different and most of the cost has its quotation; else a point, with what the requester should do.
  const small = add(differs.map((x) => x.gap)) <= grand * TOL, mostly = T(open.map((it) => it.n)) * 2 <= T(costed.map((it) => it.n));
  if (small && mostly && seen.size) return answer("info", start + notes + above, items_(extras));
  const some = (xs: string[], by = "; ") => xs.slice(0, 12).join(by) + (xs.length > 12 ? ` and ${xs.length - 12} more` : "");
  const asks = [differs.length ? `The price or quantity differs on line${s(add(differs.map((x) => x.ns.length)))} ${some(differs.map((x) => x.short))}.` : "",
    open.length && !unread && !lost.length && (fit || differs.length) ? `No quotation was found for line${s(open.length)} ${some(open.map((it) => String(it.n)), ", ")}.` : ""].filter(Boolean);
  const please = [differs.length ? `align the cost table with the quotation${s(same.length)}` : "", open.length && asks.length ? "attach what is missing" : "", lost.length ? `attach a readable copy of ${lost.join(", ")}` : ""].filter(Boolean);
  return answer("warn", start + notes + above, { items: [...list, ...extras], comment: asks.length ? `Quotations: ${asks.join(" ")} Please ${please.join(", ")} or explain the difference.`
    : `Quotations: The attached quotation${s(same.length)} (${some(same.map((x) => `${name(x)}: ${x.total ? PKR(x.total) : "prices without a total"}`))}) match${many ? "" : "es"} neither the grand total ${PKR(grand)} nor a line of the cost table. Please attach the quotations on which the cost table is based, or explain the difference.` });
}
