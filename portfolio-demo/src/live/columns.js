// The columns of a visitor's list: which heading stands for which field of the portal, and in which unit its amounts are.
import { key, writtenOut, columnNames, NAME_PATTERNS, PATTERN_RANK, newness, sameThing, MONEY_FIELDS, DATE_FIELDS, BUDGET } from "./vocabulary.js";
import { splitUnit, foreignUnit, currencyCode, withCodes } from "./amounts.js";
import { readDate } from "./dates.js";

const YEAR_BEHIND = / ?\(?(?:(?:fy|financial year|fiscal year|year) ?(?:\d{2}|20\d\d)|20\d\d)(?: ?[-/–] ?(?:20)?\d\d)?\)?$/, YEAR_BEFORE = /^(?:(?:fy|financial year|fiscal year) ?(?:\d{2}|20\d\d)|20\d\d)(?: ?[-/–] ?(?:20)?\d\d)? /;
const AS_READ = { fallback: undefined, beside: undefined, fills: undefined, regionAsSite: undefined, yesNo: undefined, guessed: false, years: false, turn: undefined, newer: undefined };
export const MONEY = new Set([...MONEY_FIELDS, BUDGET]);

/**
 * portalColumns: heading → field of the portal's own template; portalNames: its other names (lower case);
 * mine: the visitor's own words ("branch" → campus, "engineer in charge" → manager), from "Make it yours".
 */
export function columnReader({ portalColumns, portalNames, currency, mine = new Map() }) {
  const names = columnNames(portalColumns, portalNames);

  const tidy = (text) => key(text).replace(/ ?\/ ?/g, "/").replace(/^\d{1,2}[.)] /, "").replace(/ ?\*+$/, "").replace(/^% ?/, "% ").replace(/ ?[:?]+$/, "");
  const find = (text) => { const t = tidy(text), full = writtenOut(t), direct = lookUp(t); if (direct || full === t) return direct; const long = [full, full.replace(/\bcompletion\b/, "complete")].map(lookUp).find(Boolean); return long ? { ...long, own: false, rank: (long.rank || 0) + 0.5 } : null; };
  const lookUp = (t) => {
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
  /** "Superintendent / PM", "Site & Address", "Contract sum (excl. VAT)": the parts say what it is. Amounts and dates only when all known parts agree. */
  const inParts = (n) => {
    const full = writtenOut(n); if (full !== n) { const long = inParts(full); if (long) return long; }
    const parts = n.split(/ ?[/&+,|()\[\]] ?| (?:and|or) | - /).map((x) => x.trim()).filter(Boolean);
    if (parts.length < 2 || parts.length > 4) return null;
    const known = parts.map((x) => names.get(x) || (([re, field] = []) => re && { field })(NAME_PATTERNS.find(([re]) => re.test(x)))).filter(Boolean), [first] = known, mixed = known.some((x) => x.field !== first.field);
    if (!first || (known.length < parts.length && (known.length * 2 < parts.length || names.get(parts[0]) === undefined)) || (mixed && known.some((x) => MONEY.has(x.field) || DATE_FIELDS.has(x.field) || x.field === "pct_complete"))) return null;
    return { field: first.field, second: known.find((x) => x.field !== first.field)?.field || first.second, own: false, rank: PATTERN_RANK - 2 };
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
    const inUnit = unit?.name && inParts(tidy(unit.name));
    if (inUnit && MONEY.has(inUnit.field)) return { ...col, ...inUnit, currency: unit.currency || currency, scale: unit.scale, soft: !unit.currency };
    const parts = inParts(tidy(head));
    if (parts) return { ...col, ...parts, currency: null };
    return col;
  }

  /** When several headings stand for one field, the best name keeps it; the others take their second meaning or none. */
  function settle(cols) {
    const of = (field) => cols.filter((c) => c.field === field);
    for (const c of cols) c.raw ||= { field: c.field, rank: c.rank, second: c.second };
    // "Budget 2026 | Budget 2027": none of them alone is the budget, so they are named as not used.
    for (const c of cols.filter((x) => x.year)) { const same = cols.filter((x) => x.year && x.field === c.field && x.field); if (same.length > 1) for (const x of same) { x.years = true; } }
    for (const c of cols) if (c.years) c.field = undefined;
    // "Owner" leads the project only when nobody else does: beside a superintendent or a project manager it is who the work is for (readFile.js looks at the cells).
    if (of("manager").some((c) => c.second !== "segment_name")) for (const c of of("manager")) if (c.second === "segment_name") { c.rank = 1e6; c.beside = "manager"; }
    for (const field of new Set(cols.map((c) => c.field).filter(Boolean))) {
      const all = of(field), best = Math.min(...all.map((c) => c.rank));
      pair(all, all.find((c) => c.rank === best), DATE_FIELDS.has(field));
      for (const c of all) if (c.rank > best && c.turn === undefined) { c.field = undefined; c.fallback = c.second; }
      if (all.some((c) => c.turn === 0)) for (const c of all) if (c.turn === undefined) c.field = undefined;
    }
    for (const c of cols.filter((x) => x.fallback && !x.chosen).sort((a, b) => a.rank - b.rank)) if (!of(c.fallback).length) c.field = c.fallback;
    // A list that names a region and no site: the region is where its projects stand.
    if (!of("campus").length) { const [place] = of("region_name").sort((a, b) => (a.rank || 0) - (b.rank || 0)); if (place && !place.chosen) { place.field = "campus"; place.regionAsSite = true; } }
    // A contract is worth what was ordered: beside an approved budget it is neither the requested nor the recommended amount.
    if (of("bac").length) for (const c of of(BUDGET)) if (!c.chosen && /\b(contract|order|po)\b/i.test(c.head)) c.field = undefined;
    return fill(cols);
  }

  /**
   * "Revised completion" beside "Original completion": both stay, and row by row the newer one counts where it is filled (readFile.js takes them
   * in the order of `turn`). Only for dates and amounts, and only when both speak of the same thing; what the visitor chose is never paired.
   */
  function pair(all, best, isDate) {
    for (const c of all) c.turn = c.newer = undefined;
    if (all.length < 2 || !(isDate || MONEY.has(best.field)) || all.some((c) => c.chosen)) return;
    const byAge = new Map();
    for (const c of all.filter((x) => x === best || sameThing(x.head, best.head, isDate)).sort((a, b) => a.rank - b.rank)) { const age = newness(c.head, isDate); if (!byAge.has(age)) byAge.set(age, c); }
    if (byAge.size < 2) return;
    [...byAge].sort(([a], [b]) => b - a).forEach(([, c], i, list) => { c.turn = i; if (i) c.newer = list[i - 1][1].head; });
  }

  /** "Budget" fills the requested and the recommended amount, unless the list has columns of its own for them. */
  function fill(cols) {
    const of = (field) => cols.filter((c) => c.field === field);
    for (const c of of(BUDGET)) {
      c.fills = ["su_requested_amount", "df_recommended_amount"].filter((f) => !of(f).length);
      c.beside = of("bac")[0]?.head;
      if (!c.fills.length && c.beside !== undefined) c.field = undefined;
    }
    return cols;
  }

  /**
   * The visitor says what a column is, recognised or not: { heading: field }, "" = do not use it. It beats every guess: the column that held
   * the field so far gives way, and a column that had given way to a changed one gets its meaning back. Its unit may stand in the heading.
   */
  function choose(cols, use) {
    if (!cols.some((c) => c.head && use[key(c.head)] !== undefined)) return cols;
    for (const c of cols) {
      const field = c.head ? use[key(c.head)] : undefined;
      if (field === undefined) {
        if (c.guessed && !cols.some((x) => use[key(x.head)] === "name")) c.rank = PATTERN_RANK;
        else if (c.raw) Object.assign(c, AS_READ, c.raw);
        continue;
      }
      Object.assign(c, AS_READ, { field: field || undefined, own: false, rank: -1, chosen: true, second: undefined, year: false });
      const said = withCodes(c.head), unit = MONEY.has(field) && (splitUnit(said) || foreignUnit(said));
      if (unit) Object.assign(c, { currency: unit.currency || currency, scale: unit.scale, soft: !unit.currency });
    }
    return settle(cols);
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
  return { read, settle, choose, guessName, isProjectHeading };
}
