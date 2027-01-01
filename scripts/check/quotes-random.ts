// Random cost tables and quotations whose truth is known, and a reader that takes every sentence of epdd-sync/quotes.ts apart and compares it with that truth.
//   deno run -A --no-lock --node-modules-dir=none scripts/check/quotes-random.ts [papers] [seed]      (a fault prints its paper; the seed brings it back)
// deno-lint-ignore-file no-explicit-any
import { compareQuotations } from "../../supabase/functions/epdd-sync/quotes.ts";
const [COUNT, SEED] = [Number(Deno.args[0] ?? 4000), Number(Deno.args[1] ?? 1)];
let seed = SEED;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1)), pick = <T>(a: T[]): T => a[int(0, a.length - 1)], chance = (p: number) => rnd() < p, sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const mix = <T>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = int(0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const THINGS = "Laptop,Desktop,Projector,Printer,Office chair,Visitor chair,Table,Cabinet,Split AC,Ceiling fan,Centrifuge,Microscope,Balance,Autoclave,Tiles,Paint,Partition,Camera,Solar system,Licence".split(","), FIRMS = ["Alpha Traders", "Bravo Scientific", "Crescent Furniture", "Delta Systems", "Eastern Medical"];
type Cost = { id: number; d: string; q: number; u: number; t: number; kind: "item" | "contingency" | "tax" | "delivery" };
type Line = { id: number; d: string; qty: number; amt: number };
type Quote = { firm: string; lines: Line[]; total: number; before: number | null; f: number; cur: string; readable: boolean; kind: string; twin: boolean };
/** A group is one thing: one or two cost lines (two rooms), and one or several quoted lines (rooms, parts of a set, works of a lump sum). */
type Group = { id: number; name: string; need: number; u: number; rows: number; parts: number; lump: boolean };

const make = () => {
  const rows: Cost[] = [], groups: Group[] = mix(THINGS).slice(0, int(1, 7)).map((name, id) => ({ id, name, need: int(1, 12), u: int(2, 300) * 1000 + (chance(0.3) ? int(1, 999) : 0), rows: 1, parts: 1, lump: false }));
  for (const g of groups) {
    if (chance(0.15)) { g.lump = true; g.need = 1; g.parts = int(2, 5); } else if (chance(0.15)) g.parts = int(2, 3);
    if (!g.lump && g.need > 1 && chance(0.15)) { g.rows = 2; const a = int(1, g.need - 1); for (const q of [a, g.need - a]) rows.push({ id: g.id, d: `${g.name}, room ${rows.length + 1}`, q, u: g.u, t: q * g.u, kind: "item" }); }
    else rows.push({ id: g.id, d: g.name, q: g.need, u: g.u, t: g.need * g.u, kind: "item" });
  }
  const order = mix(rows), goods = sum(order.map((r) => r.t));
  const gst = chance(0.12); if (gst) { const t = Math.round(goods * 0.18); order.push({ id: -1, d: "GST 18%", q: 1, u: t, t, kind: "tax" }); }
  if (chance(0.15)) { const t = Math.min(5000 * int(1, 10), Math.round(goods * 0.2)); order.push({ id: -2, d: "Delivery charges", q: 1, u: t, t, kind: "delivery" }); }
  if (chance(0.3)) { const t = Math.round(goods * 0.1); order.push({ id: -3, d: pick(["Contingency 10%", "Contigency cost"]), q: 1, u: t, t, kind: "contingency" }); }
  /** The lines of one thing in a paper: as needed, or with another number, another price, or for one piece. */
  const offer = (g: Group, off: number): Line[] => {
    let qty = g.need, u = g.u * off;
    if (chance(0.1) && !g.lump) qty = Math.max(1, qty + pick([-3, -2, -1, 1, 2, 5])); if (chance(0.12)) u *= pick([0.7, 0.8, 0.9, 1.1, 1.25, 1.5]); if (chance(0.06)) qty = 1;
    u = Math.round(u); const names = (n: number) => Array.from({ length: n }, (_, i) => `${g.name} ${g.lump ? "work" : n > 1 ? "part" : "model"} ${String.fromCharCode(65 + i)}`);
    if (g.parts === 1) return [{ id: g.id, d: names(1)[0], qty, amt: qty * u }];
    if (g.lump) { const cut = Array.from({ length: g.parts }, () => int(1, 9)), all = sum(cut), a = cut.map((c) => Math.floor(u * c / all)); a[0] += u - sum(a); return names(g.parts).map((d, i) => ({ id: g.id, d, qty: pick([1, 1, 4, 20]), amt: a[i] })); }
    const a = Array.from({ length: g.parts - 1 }, () => Math.max(1, Math.floor(u * int(5, 30) / 100))), first = u - sum(a); return names(g.parts).map((d, i) => ({ id: g.id, d, qty, amt: qty * (i ? a[i - 1] : first) }));
  };
  const extra = (): Line => ({ id: -9, d: pick(["Bag", "Carpet", "Generator", "Water pump"]), qty: int(1, 4), amt: 1000 * int(3, 400) });
  const paper = (firm: string, lines: Line[]): Quote => { const s = sum(lines.map((l) => l.amt)), f = chance(0.2) ? 1.18 : chance(0.06) ? 0.85 : 1, none = f === 1 && chance(0.1); return { firm, lines: mix(lines), total: none ? 0 : Math.round(s * f), before: f > 1 && chance(0.6) ? s : null, f, cur: "PKR", readable: true, kind: pick(["quotation", "quotation", "quotation", "boq"]), twin: false }; };
  const quotes: Quote[] = [], firms = mix(FIRMS), things = mix(groups);
  if (chance(0.4)) for (let k = 0, n = int(1, 3); k < n; k++) quotes.push(paper(firms[k], [...(chance(0.15) ? things.slice(1) : things).flatMap((g) => offer(g, k ? pick([0.9, 0.95, 1.04, 1.1, 1.2]) : 1)), ...(chance(0.25) ? [extra()] : [])]));
  else { let rest = [...things]; for (let k = 0, n = int(1, 3); k < n && rest.length; k++) { const take = k === n - 1 ? rest.length : int(1, rest.length); quotes.push(paper(firms[k], [...rest.slice(0, take).flatMap((g) => offer(g, 1)), ...(chance(0.25) ? [extra()] : [])])); rest = rest.slice(take); } if (quotes.length > 1 && chance(0.25)) quotes.splice(int(0, quotes.length - 1), 1); }
  for (const x of quotes) { if (chance(0.06)) { x.cur = "USD"; } else if (chance(0.05)) x.readable = false; else if (chance(0.06)) x.kind = "comparison"; }
  if (chance(0.08)) quotes.push({ ...pick(quotes), twin: true });
  return { rows: order, groups, quotes: quotes.filter((x) => x.lines.length), gst };
};
type Papers = ReturnType<typeof make>;
const near = (a: number, b: number) => b > 0 && Math.abs(a - b) <= Math.max(1, b * 0.01), N = (s: string) => Number(s.replace(/,/g, "")), exactly = (a: number, b: number) => Math.abs(a - b) < 0.006;
const ask = (p: Papers) => { const grand = sum(p.rows.map((r) => r.t)), at = (id: number) => p.rows.flatMap((r, i) => r.id === id ? [i + 1] : []);
  return { grand, r: compareQuotations({ items: p.rows.map((r) => ({ description: r.d, qty: r.q, unit_cost: r.u, total: r.t })), grand, currency: "PKR" }, { charge_lines: at(-1).concat(at(-2), at(-3)),
    quotations: p.quotes.map((x, i) => ({ file_number: i + 1, readable: x.readable, kind: x.kind, currency: x.cur, total: x.total, total_label: x.total ? "Total" : "", total_before_tax: x.before, tax_included: x.f > 1 ? true : null, vendor: x.firm, total_is_for: [], lines: x.lines.map((l) => ({ description: l.d, qty: l.qty, amount: l.amt, cost_lines: at(l.id) })) })) }, p.quotes.map((_, i) => ({ title: `File ${i + 1}` }))) }; };

/** What is false in the answer. */
const wrong = (p: Papers): string[] => {
  const { grand, r } = ask(p), out: string[] = [], bad = (what: string, words: unknown = "") => out.push(`${what}: ${words}`), says = r.detail, all = [says, ...(r.items ?? [])], row = (n: number) => p.rows[n - 1];
  const goods = p.rows.map((x, i) => ({ ...x, n: i + 1 })).filter((x) => x.kind === "item"), contingency = sum(p.rows.filter((x) => x.kind === "contingency").map((x) => x.t)), g = p.gst ? [1, 1.18] : [1], T = (ns: number[]) => sum(ns.map((n) => row(n).t));
  const here = p.quotes.filter((x) => x.readable && x.cur === "PKR" && !x.twin), real = here.filter((x) => x.kind !== "comparison"), firmOf = (f: string) => p.quotes.filter((x) => x.firm === f);
  /** Does this paper give the price of this thing? By the amount of all its lines, or of one piece where every line is for one. */
  const gives = (x: Quote, id: number) => {
    const ls = x.lines.filter((l) => l.id === id), rows = p.rows.filter((c) => c.id === id), s = sum(ls.map((l) => l.amt)), c = rows[0];
    return ls.length > 0 && [1, x.f].some((f) => g.some((h) => near(s * f, sum(rows.map((c) => c.t)) * h) || (ls.every((l) => l.qty === 1) && near(s * f, c.u * h))
      || (rows.length === 1 && ls.some((l) => (near(l.amt * f, c.t * h) && (l.qty === 1 || c.q === 1 || l.qty === c.q)) || (near(l.amt * f / l.qty, c.u * h) && (l.qty === 1 || l.qty === c.q))))));
  };
  /** Or its total is to the rupee that of all its things in the cost table (190,000 for something else can be what is missing at another). */
  const exact = (x: Quote, id: number) => { const ids = new Set(x.lines.map((l) => l.id)), t = sum(p.rows.filter((c) => ids.has(c.id)).map((c) => c.t)); return ids.has(id) && Math.abs(x.total - t) <= ids.size; };
  const priced = (id: number) => real.some((x) => gives(x, id) || exact(x, id)), quoted = (id: number, xs = real) => xs.some((x) => x.lines.some((l) => l.id === id)), whole = says.match(/matches the grand total/) && !says.startsWith("No ");
  if (/NaN|undefined|null|\bInfinity/.test(JSON.stringify(r))) bad("nonsense", JSON.stringify(r));
  // "3 of 5 cost lines have their quoted price"
  for (const m of says.matchAll(/(\d+) of (\d+) cost lines (?:has|have)/g)) { const yes = goods.filter((x) => priced(x.id)).length; if (+m[2] !== goods.length || +m[1] !== yes) bad("the number of lines with a price", `${m[0]}, really ${yes} of ${goods.length}`); }
  if (/(Every|The) cost line has its quoted price/.test(says) && !goods.every((x) => priced(x.id))) bad("every cost line has its price", says);
  // "No quoted item was found for cost lines 3 (…); 4 (…) and 2 more"
  for (const m of says.matchAll(/No quoted item was found for cost lines? (.*?)(?: and (\d+) more \(PKR ([\d,.]+) together\))?\.(?= |$)/g)) { const ns = [...m[1].matchAll(/(?:^|; )(\d+) \(/g)].map((x) => +x[1]); for (const n of ns) if (quoted(row(n).id)) bad("no item was found, but there is one", m[0]);
    const none = goods.filter((x) => !quoted(x.id) && !quoted(x.id, p.quotes.filter((y) => y.readable && y.cur !== "PKR")) && !here.filter((y) => y.kind === "comparison").some((y) => gives(y, x.id))); if (ns.length + Number(m[2] ?? 0) !== none.length) bad("another number of lines without an item", `${m[0]}, really ${none.map((x) => x.n)}`); if (m[3] && !exactly(N(m[3]), sum(none.filter((x) => !ns.includes(x.n)).map((x) => x.t)))) bad("the sum of the others", m[0]); }
  // "Line 4 (Laptop): the quotation of House A has “Laptop model A”, 3 × PKR 5,000; the cost table has 4 × PKR 5,000."
  for (const t of all) for (const m of t.matchAll(/Lines? ([\d, ]+) \([^()]*\): the (?:quotation|BOQ)(?: of ([^“]*?))? has (.*?)( before tax| before the discount)?; the cost table has (?:(\d+) × )?PKR ([\d,.]+?)( in all)?\.(?= |$)/g)) {
    const ns = m[1].split(",").map(Number), id = row(ns[0]).id, x = m[2] ? real.filter((y) => y.firm === m[2]) : real, mine = x.flatMap((y) => y.lines.filter((l) => l.id === id));
    if (ns.some((n) => row(n).id !== id)) bad("lines of two things", m[0]); if (priced(id)) bad("a difference, but the price is there", m[0]);
    const many = /^(\d+) items, /.exec(m[3]), all = /together (?:(\d+) × )?PKR ([\d,.]+)$/.exec(m[3]);
    if (many && !x.some((y) => y.lines.filter((l) => l.id === id).length === +many[1])) bad("another number of items", m[0]);
    if (all && !x.some((y) => y.total > 0 && Math.abs(sum(y.lines.filter((l) => l.id === id).map((l) => l.amt)) - Number(all[1] ?? 1) * N(all[2])) < 0.01 * Number(all[1] ?? 1))) bad("the sum of several items", m[0]);
    for (const l of m[3].matchAll(/“([^”]*)”, (?:(\d+) × )?PKR ([\d,.]+\d)/g)) if (!mine.some((y) => y.d === l[1] && y.qty === Number(l[2] ?? 1) && Math.abs(y.amt / y.qty - N(l[3])) < 0.006)) bad("a quoted line that is not on the paper", m[0]);
    if (m[4] && !x.some((y) => m[4].includes("tax") ? y.f > 1 : y.f < 1)) bad("before tax or discount", m[0]);
    const q = Number(m[5] ?? 1), u = N(m[6]), rows = ns.map(row); if (q !== (m[7] ? sum(rows.map((c) => c.q)) : rows[0].q) || Math.abs(u - rows[0].u) > 0.006) bad("the cost table's own figures", m[0]); }
  // "House A: PKR 5,000 (Total) — matches cost lines 1, 2 together" and the same in the sentence
  for (const t of all) for (const m of t.matchAll(/(?:^|Another paper, )([^:“.]+?): (?:PKR ([\d,.]+?)(?: \(Total\)| before tax \(([\d,.]+) with tax\)))(?:, attached twice)?,? (?:— )?(?:PKR ([\d,.]+) before tax )?matches (the grand total less contingency|the grand total|cost lines? ([\d, ]+)|the unit cost of cost line (\d+))/g)) {
    const a = N(m[4] ?? m[2]), ns = m[6] ? m[6].split(",").map(Number) : [], to = m[6] ? T(ns) : m[7] ? row(+m[7]).u : grand - (m[5].includes("less") ? contingency : 0), times = / as (\d+) ×/.exec(t)?.[1];
    if (!near(a * Number(times ?? 1), to)) bad("it does not match", t); if (!firmOf(m[1]).some((x) => exactly(x.total, N(m[3] ?? m[2])) || x.before === N(m[2]) || exactly(x.total, N(m[2])))) bad("a total that is not on the paper", t);
    if (ns.length && !firmOf(m[1]).some((x) => x.lines.every((l) => l.id === -9 || ns.some((n) => row(n).id === l.id) || p.rows.every((c) => c.id !== l.id)))) bad("its items belong to other lines too", t); }
  if (p.gst && /tax is not in the cost table|that the quotation adds is not/.test(says)) bad("the tax is in the cost table", says);
  for (const t of r.items ?? []) { const m = /^([^:“]+?): .*? — (?:gives the price of cost lines? ([\d, ]+))?(?:; )?(?:another price or quantity than cost lines? ([\d, ]+))?$/.exec(t); if (!m || (!m[2] && !m[3])) continue; const xs = real.filter((x) => x.firm === m[1]);
    for (const n of (m[2] ?? "").split(",").filter(Boolean).map(Number)) if (!xs.some((x) => gives(x, row(n).id))) bad("gives the price", `${t} → ${n}`); for (const n of (m[3] ?? "").split(",").filter(Boolean).map(Number)) if (!xs.some((x) => x.lines.some((l) => l.id === row(n).id) && !gives(x, row(n).id))) bad("another price or quantity", `${t} → ${n}`); }
  for (const t of r.items ?? []) if (/none of its items/.test(t) && !real.some((x) => t.startsWith(x.firm) && x.lines.every((l) => l.id < 0 && !p.rows.some((c) => c.id === l.id)))) bad("none of its items", t);
  // sums of quotations, lower offers, twins
  const add = /^The (\d+) quotations add up to PKR ([\d,.]+), which matches (the grand total less contingency|the grand total)/.exec(says); if (add) { const s = sum(real.map((x) => x.total)), ids = real.flatMap((x) => [...new Set(x.lines.map((l) => l.id))]).filter((id) => id >= 0); if (+add[1] !== real.length || !exactly(N(add[2]), s) || !near(s, grand - (add[3].includes("less") ? contingency : 0))) bad("they do not add up", says); if (new Set(ids).size !== ids.length) bad("offers for the same things added up", says); }
  const low = /^The cost table follows ([^:]+): .*? — ([^:]+): PKR ([\d,.]+) /.exec(says); if (low) { const [a, b] = [low[1], low[2]].map((f) => real.find((x) => x.firm === f)!), ids = [...new Set(a.lines.map((l) => l.id))].filter((id) => id >= 0); if (b.total >= a.total || ids.some((id) => sum(b.lines.filter((l) => l.id === id).map((l) => l.qty)) < Math.min(sum(a.lines.filter((l) => l.id === id).map((l) => l.qty)), p.groups.find((x) => x.id === id)!.need))) bad("not a lower offer for the same", says); }
  for (const t of r.items ?? []) if (/attached twice/.test(t) && !p.quotes.some((x) => x.twin && t.startsWith(x.firm))) bad("attached twice", t);
  // the result, and the reply
  const fine = goods.every((x) => priced(x.id)); if (r.status === "pass" && !fine && !whole && !add) bad("pass, but a line has no price", says); if (r.status === "warn" && fine && !low && goods.length) bad("a point, but every line has its price", says); if (r.status === "warn" !== !!r.comment) bad("a reply exactly when there is a point", says);
  for (const m of (r.comment ?? "").matchAll(/No quotation was found for lines? ([\d, ]+)/g)) for (const n of m[1].split(",").map(Number)) if (quoted(row(n).id)) bad("reply: no quotation", `${m[0]} → ${n}`);
  for (const m of (r.comment ?? "").matchAll(/(?:^|; |lines? )([\d and]+?) \(quoted/g)) for (const n of m[1].split(" and ").map(Number)) if (!quoted(row(n).id) || priced(row(n).id)) bad("reply: differs", `${m[0]} → ${n}`);
  for (const x of p.quotes) if (!x.readable && real.length && !/could not be read/.test(says) && !whole && !add && !low && !/^.* matches the grand total/.test(says)) bad("a file that could not be read is not mentioned", says);
  return out;
};
const show = (p: Papers) => { const { r, grand } = ask(p); return [`  cost table ${grand}: ${p.rows.map((x, i) => `${i + 1}. ${x.d} ${x.q}×${x.u}`).join(" | ")}`, ...p.quotes.map((x) => `  ${x.firm}${x.twin ? " (again)" : ""} ${x.kind} ${x.cur} total ${x.total}${x.before ? ` before tax ${x.before}` : ""}${x.readable ? "" : " UNREADABLE"}: ${x.lines.map((l) => `${l.d} ${l.qty}→${l.amt}`).join(" | ")}`), `  ${r.status}: ${r.detail}`, ...(r.items ?? []).map((t) => `     · ${t}`), ...(r.comment ? [`     reply: ${r.comment}`] : [])].join("\n"); };
const kinds = new Map<string, { n: number; first: string }>(), states = new Map<string, number>(); let faulty = 0;
for (let i = 0; i < COUNT; i++) { const from = seed, p = make(), w = wrong(p); const st = ask(p).r.status; states.set(st, (states.get(st) ?? 0) + 1); if (w.length) { faulty++; for (const x of new Set(w.map((t) => t.split(":")[0]))) { const k = kinds.get(x), text = `seed ${from}\n  → ${w.find((t) => t.startsWith(x))}\n${show(p)}`; if (!k) kinds.set(x, { n: 1, first: text }); else { k.n++; if (text.length < k.first.length) k.first = text; } } } }
for (const [k, v] of [...kinds].sort((a, b) => b[1].n - a[1].n)) console.log(`FAIL ${k} (${v.n} of ${COUNT})\n${v.first}\n`);
console.log(`${faulty ? "FAILED" : "ok"}: ${COUNT - faulty} of ${COUNT} random papers told truly (${[...states].map(([s, n]) => `${s} ${n}`).join(", ")})`);
if (faulty) Deno.exit(1);
