// A paper that the PMO has confirmed is read once more by Claude: what does it read otherwise? Only figures, dates and names are compared, in code; how a
// text is worded is no difference, and neither is what Claude does not find on the paper. Pure, no Deno APIs (test: scripts/check/readers.ts).
type Row = Record<string, unknown>;
export type Difference = { field: string; kept: string; claude: string };

const NONE = "—", MOST = 12;
const rows = (v: unknown) => (Array.isArray(v) ? v : []) as Row[];
const num = (v: unknown) => v == null || v === "" || !isFinite(Number(v)) ? null : Number(v);
const fmt = (n: number | null) => n == null ? NONE : n.toLocaleString("en-US", { maximumFractionDigits: 2 });
const day = (v: unknown) => { const s = String(v ?? "").slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null; };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtDay = (s: string | null) => s ? `${Number(s.slice(8))} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}` : NONE;
const text = (v: unknown, max = 90) => { const s = String(v ?? "").replace(/\s+/g, " ").trim(); return s.length > max ? s.slice(0, max - 1) + "…" : s; };
/** A company's name without what is written one way or another: "M/s. ABC Traders (Pvt) Ltd" = "ABC Traders". */
const firm = (v: unknown) => String(v ?? "").toLowerCase().replace(/\bm\s*\/\s*s\b\.?|\bmessrs\b\.?|\b(pvt|private|ltd|limited|company|co|inc|llc|smc)\b\.?/g, " ").replace(/&/g, "and").replace(/[^\p{L}\d]/gu, "");
const sameFirm = (a: unknown, b: unknown) => { const x = firm(a), y = firm(b); return x === y || (Math.min(x.length, y.length) >= 5 && (x.includes(y) || y.includes(x))); };
/** A subject without "Re:", "Fw:" and signs. */
const subject = (v: unknown) => String(v ?? "").toLowerCase().replace(/^(\s*(re|fw|fwd)\s*:)+/, "").replace(/[^\p{L}\d]/gu, "");
const near = (a: number | null, b: number | null) => a === b || (a != null && b != null && Math.abs(a - b) <= 1);

class Found {
  list: Difference[] = [];
  add(field: string, kept: string, claude: string) { if (kept !== claude) this.list.push({ field, kept: text(kept), claude: text(claude) }); }
  money(field: string, kept: unknown, claude: unknown) { const a = num(kept), b = num(claude); if (b != null && !near(a, b)) this.add(field, fmt(a), fmt(b)); }
  date(field: string, kept: unknown, claude: unknown) { const a = day(kept), b = day(claude); if (b && a !== b) this.add(field, fmtDay(a), fmtDay(b)); }
  /** Lines with a price: their amounts, and lines that only Claude reads (not those that it did not find). The same lines in another order are the same lines. */
  lines(what: string, was: Row[], is: Row[], name: string, amount: string) {
    const priced = (l: Row[]) => l.map((x, i) => ({ n: i + 1, name: x[name], amount: num(x[amount]) })).filter((x) => x.amount), kept = priced(was), claude = priced(is), What = what[0].toUpperCase() + what.slice(1);
    if (!claude.length) return;
    if (kept.length !== claude.length) {
      if (claude.length > kept.length) this.add(`${What}s with a price`, String(kept.length), String(claude.length));
      const left = [...kept], take = (is: (k: typeof kept[0]) => boolean) => { const i = left.findIndex(is); return i < 0 ? null : left.splice(i, 1)[0]; };
      const other = claude.filter((x) => !take((k) => near(k.amount, x.amount)));
      for (const x of other.slice(0, 3)) { const k = take((k) => !!subject(k.name) && subject(k.name) === subject(x.name)); this.add(k ? `${What} ${k.n}: ${text(k.name, 60)}` : `Only Claude reads: ${text(x.name, 60)}`, fmt(k?.amount ?? null), fmt(x.amount)); }
      return;
    }
    const sorted = (l: typeof kept) => l.map((x) => x.amount ?? -1).sort((a, b) => a - b), a = sorted(kept), b = sorted(claude);
    if (a.every((x, i) => near(x, b[i]))) return;
    kept.forEach((k, i) => { if (!near(k.amount, claude[i].amount)) this.add(`${What} ${k.n}: ${text(k.name || claude[i].name, 60)}`, fmt(k.amount), fmt(claude[i].amount)); });
  }
  done(): Difference[] { const more = this.list.length - MOST; return more > 0 ? [...this.list.slice(0, MOST), { field: "And", kept: NONE, claude: `${more} more` }] : this.list; }
}

/** A comparative statement: a pmo_pr_documents row beside Claude's cleaned reading. */
export function csDiffers(kept: Row, now: Row): Difference[] {
  const f = new Found(), was = (kept.reading ?? {}) as Row, is = (now.reading ?? {}) as Row;
  f.money("Total", kept.total_amount ?? was.total_amount, now.total_amount);
  const a = kept.approved_vendor ?? was.approved_vendor, b = now.approved_vendor;
  // "A + B": each was chosen for a part.
  if (b && !sameFirm(a, b) && !(/ \+ /.test(String(b)) && String(b).split(/\s+\+\s+/).every((x) => firm(a).includes(firm(x))))) f.add("Approved vendor", text(a) || NONE, text(b));
  f.date("Date", was.cs_date, is.cs_date);
  if (kept.reading) f.lines("item", rows(was.items), rows(is.items), "name", "amount");
  for (const v of rows(was.vendors)) { const w = rows(is.vendors).find((x) => sameFirm(x.name, v.name)); if (w && !sameFirm(v.name, a)) f.money(`Quotation of ${text(v.name, 60)}`, v.total, w.total); }
  return f.done();
}
/** The screenshot of a "PR released" email. */
export function emailDiffers(kept: Row, now: Row): Difference[] {
  const f = new Found(), was = (kept.reading ?? {}) as Row, is = (now.reading ?? {}) as Row;
  f.date("PR released on", kept.released_on ?? was.sent_date, now.released_on);
  const a = kept.email_subject ?? was.subject, b = now.email_subject;
  if (a && b && subject(a) !== subject(b)) f.add("Subject", text(a), text(b));
  if (was.amount != null && is.amount != null) f.money("Amount", was.amount, is.amount);
  const pr = (v: unknown) => String(v ?? "").replace(/\D/g, "");
  if (pr(was.pr_number) && pr(is.pr_number) && pr(was.pr_number) !== pr(is.pr_number)) f.add("PR number", text(was.pr_number), text(is.pr_number));
  return f.done();
}
/** A project change request: a project_pcrs row beside Claude's cleaned reading. */
export function pcrDiffers(kept: Row, now: Row): Difference[] {
  const f = new Found();
  f.date("Date of the PCR", kept.pcr_date, now.pcr_date);
  f.money("Baseline budget", kept.baseline_cost, now.baseline_cost); f.money("Additional cost", kept.additional_cost, now.additional_cost); f.money("Revised budget", kept.revised_cost, now.revised_cost);
  f.date("Start date", kept.start_date, now.start_date); f.date("Finish date", kept.finish_date, now.finish_date);
  f.lines("deliverable", rows(kept.deliverables), rows(now.deliverables), "item", "total");
  return f.done();
}
