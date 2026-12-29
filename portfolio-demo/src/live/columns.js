// The columns of a visitor's list: which heading stands for which field of the portal, and in which unit its amounts are.
import { key, columnNames, NAME_PATTERNS, PATTERN_RANK, MONEY_FIELDS, BUDGET } from "./vocabulary.js";
import { splitUnit, foreignUnit, currencyCode, withCodes } from "./amounts.js";
import { readDate } from "./dates.js";

const YEAR_BEHIND = / ?\(?(?:(?:fy|financial year|fiscal year|year) ?(?:\d{2}|20\d\d)|20\d\d)(?: ?[-/–] ?(?:20)?\d\d)?\)?$/, YEAR_BEFORE = /^(?:(?:fy|financial year|fiscal year) ?(?:\d{2}|20\d\d)|20\d\d)(?: ?[-/–] ?(?:20)?\d\d)? /;
export const MONEY = new Set([...MONEY_FIELDS, BUDGET]);

/**
 * portalColumns: heading → field of the portal's own template; portalNames: its other names (lower case);
 * mine: the visitor's own words ("branch" → campus, "engineer in charge" → manager), from "Make it yours".
 */
export function columnReader({ portalColumns, portalNames, currency, mine = new Map() }) {
  const names = columnNames(portalColumns, portalNames);

  const find = (text) => {
    const t = key(text).replace(/ ?\/ ?/g, "/").replace(/^\d{1,2}[.)] /, "").replace(/ ?\*+$/, "").replace(/^% ?/, "% ").replace(/ ?[:?]+$/, "");
    const n = names.has(t) ? t : t.replace(/ ?(\([dmy/. -]{3,}\)|[dmy]{1,4}[-/.][dmy]{1,4}[-/.][dmy]{2,4})$/, "");       // "Start (dd/mm/yyyy)"
    const known = names.get(n);
    if (mine.has(n)) return { field: mine.get(n), own: false, rank: 0.5, second: known?.field };
    if (known) return { ...known };
    // "Budget 2026/27", "FY26 budget", "Est. cost": the year and the short word change nothing about what the column is
    const plain = n.replace(/\best\.? /, "estimated ").replace(/\bappr\.? /, "approved ").replace(/^(planned|estimated|expected) (budget|cost)s?$/, "$2"), noYear = plain.replace(YEAR_BEHIND, "").replace(YEAR_BEFORE, "");
    const bare = noYear && noYear !== n && names.get(noYear);
    if (bare) return { ...bare, own: false, rank: (bare.rank || 0) + 0.5, year: noYear !== plain };
    // "Budget (approved)" is the approved budget, "Physical progress (%)" the physical progress
    const turned = /^(.+?) ?\(([a-z ]+)\)$/.exec(plain), other = turned ? names.get(`${turned[2]} ${turned[1]}`) : /%/.test(plain) ? names.get(plain.replace(/ ?\(?%\)? ?/g, " ").trim()) : null;
    if (other && (turned || other.field === "pct_complete")) return { ...other, own: false, rank: (other.rank || 0) + 0.5 };
    const i = NAME_PATTERNS.findIndex(([re]) => re.test(n));
    return i < 0 ? null : { field: NAME_PATTERNS[i][1], own: false, rank: PATTERN_RANK + i };
  };

  /**
   * One heading: { head, field, own, rank, second } and for amounts { currency, scale, soft }.
   * soft: only the scale stands in the heading, so a currency sign in a cell still counts.
   */
  function read(text) {
    const head = String(text ?? "").replace(/\s+/g, " ").trim(), col = { head };
    if (!head) return col;
    const inMillions = (name) => find(name + " (M)") ?? find(name);
    const plainCurrency = /^(.+?) ?\((USD|GBP|AED|PKR|EUR|SAR|US\$|\$|£|€)\)$/i.exec(head);
    const direct = plainCurrency ? inMillions(plainCurrency[1]) : find(head), said = withCodes(head);
    if (direct) return { ...col, ...direct, currency: plainCurrency && MONEY.has(direct.field) ? currencyCode(plainCurrency[2]) : null };
    const before = /^(usd|us\$|\$|gbp|£|aed|pkr|eur|€|sar|[a-z]{3}) (.{4,})$/i.exec(said);                 // "USD budget"
    if (before && !find(before[1]) && (/^(usd|us\$|\$|gbp|£|aed|pkr|eur|€|sar)$/i.test(before[1]) || foreignUnit(`x ${before[1]}`))) { const c = read(`${before[2]} (${before[1]})`); if (MONEY.has(c.field)) return { ...c, head }; }
    const unit = splitUnit(said), named = unit && inMillions(unit.name);
    if (named && MONEY.has(named.field)) return { ...col, ...named, currency: unit.currency || currency, scale: unit.scale, soft: !unit.currency };
    if (unit && /^(grand )?totals?$/i.test(unit.name)) return { ...col, field: BUDGET, own: false, rank: PATTERN_RANK - 1, currency: unit.currency || currency, scale: unit.scale, soft: !unit.currency };   // "Total (£k)"
    const foreign = foreignUnit(said), amount = foreign && inMillions(foreign.name);
    if (amount && MONEY.has(amount.field)) return { ...col, ...amount, currency: foreign.currency, scale: foreign.scale };
    return col;
  }

  /** When several headings stand for one field, the best name keeps it; the others take their second meaning or none. */
  function settle(cols) {
    const of = (field) => cols.filter((c) => c.field === field);
    // "Budget 2026 | Budget 2027": none of them alone is the budget, so they are named as not used.
    for (const c of cols.filter((x) => x.year)) { const same = cols.filter((x) => x.year && x.field === c.field && x.field); if (same.length > 1) for (const x of same) { x.years = true; } }
    for (const c of cols) if (c.years) c.field = undefined;
    for (const field of new Set(cols.map((c) => c.field).filter(Boolean))) {
      const best = Math.min(...of(field).map((c) => c.rank));
      for (const c of of(field)) if (c.rank > best) { c.field = undefined; c.fallback = c.second; }
    }
    for (const c of cols.filter((x) => x.fallback).sort((a, b) => a.rank - b.rank)) if (!of(c.fallback).length) c.field = c.fallback;
    // A contract is worth what was ordered: beside an approved budget it is neither the requested nor the recommended amount.
    if (of("bac").length) for (const c of of(BUDGET)) if (/\b(contract|order|po)\b/i.test(c.head)) c.field = undefined;
    // "Budget" fills the requested and the recommended amount, unless the list has columns of its own for them.
    for (const c of of(BUDGET)) {
      c.fills = ["su_requested_amount", "df_recommended_amount"].filter((f) => !of(f).length);
      c.beside = of("bac")[0]?.head;
      if (!c.fills.length && c.beside !== undefined) c.field = undefined;
    }
    return cols;
  }

  /** No heading says "project": the first column of mostly different texts is the name (else a site column that reads like names). */
  function guessName(cols, rows) {
    for (const second of [false, true]) for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (!c?.head || (second ? c.field !== "campus" || !c.rank : c.field)) continue;
      const cells = rows.map((r) => r[i]).filter(Boolean);
      const texts = cells.filter((x) => typeof x.v === "string" && /[^\d\s.,:;%$£€()+-]{2}/.test(x.v) && readDate(x.v) === null).map((x) => key(x.v));
      if (texts.length && texts.length >= 0.6 * cells.length && cells.length >= 0.5 * rows.length && new Set(texts).size >= 0.7 * texts.length) return i;
    }
    return -1;
  }
  const isProjectHeading = (text) => { const f = names.get(key(text)); return !!f && (f.field === "code" || f.field === "name"); };
  return { read, settle, guessName, isProjectHeading };
}
