// Amounts as people write them: "USD 1.2m", "£450k", "1.234.567,89", "(12,500)", "Budget ($'000)", "All figures in USD thousands".
// The currencies the demo can convert come from "Make it yours"; every other one is recognised by its sign or code, so that the
// preview can say what happens to it.

const KNOWN = [["PKR", /pkr|₨|\brs\b|\brupees?\b/i], ["USD", /usd|us\$|\bdollars?\b|(^|[^a-z])\$/i], ["GBP", /gbp|£|\bpounds?\b|\bsterling\b/i],
  ["AED", /aed|د\.إ|\bdirhams?\b/i], ["EUR", /eur|€/i],
  ["SAR", /(^|[^a-z])sar(?![a-z])|\briyals?\b|﷼/i]];
const CODES = "chf|cad|aud|nzd|sek|nok|dkk|isk|pln|czk|huf|ron|bgn|rsd|uah|gel|kzt|inr|lkr|bdt|npr|qar|omr|kwd|bhd|jod|lbp|iqd|egp|mad|dzd|tnd|zar|ngn|ghs|kes|ugx|tzs|rwf|etb|xof|xaf|sgd|hkd|twd|myr|thb|idr|php|vnd|jpy|cny|rmb|krw|ils|mxn|brl|ars|clp|cop|pen|rub";
const OTHER = new RegExp(`(?:^|[^a-z])(${CODES}|try|zł|kr)(?![a-z])|([₺₹¥₩₪₽])`, "i");
// Currencies written out, or as a dollar of another country, as their codes: "Canadian dollars" are no US dollars.
const SPOKEN = [[/\bcfa francs?\b/gi, "XOF"], [/\b(?:swiss )?francs?\b|\bsfr\b\.?/gi, "CHF"], ...Object.entries({ canadian: "CAD", australian: "AUD", "new zealand": "NZD", singapore: "SGD", "hong kong": "HKD", taiwan: "TWD" }).map(([w, code]) => [new RegExp(`\\b${w} dollars?\\b`, "gi"), code]),
  [/\bindian rupees?\b/gi, "INR"], [/\bsri lankan? rupees?\b/gi, "LKR"], [/\bnepal(?:i|ese) rupees?\b/gi, "NPR"], [/\begyptian pounds?\b/gi, "EGP"], [/\bqatari (?:riyals?|rials?)\b/gi, "QAR"], [/\bomani (?:riyals?|rials?)\b/gi, "OMR"], [/\bmoroccan dirhams?\b/gi, "MAD"],
  [/\bkuwaiti dinars?\b/gi, "KWD"], [/\bbahraini dinars?\b/gi, "BHD"], [/\bjordanian dinars?\b/gi, "JOD"], [/\b(?:turkish )?liras?\b/gi, "TRY"], [/\bswedish kron(?:a|or)\b/gi, "SEK"], [/\bnorwegian kroner?\b/gi, "NOK"], [/\bdanish kroner?\b/gi, "DKK"], [/\bzloty(?:ch|s)?\b/gi, "PLN"],
  [/\byen\b/gi, "JPY"], [/\b(?:yuan|renminbi)\b/gi, "CNY"], [/\brands?\b/gi, "ZAR"], [/(^|[^a-z])(ca?|au?|nz|hk|s|r)\$/gi, (all, before, land) => before + { c: "CAD", ca: "CAD", a: "AUD", au: "AUD", nz: "NZD", hk: "HKD", s: "SGD", r: "BRL" }[land.toLowerCase()]]];
export const withCodes = (text) => SPOKEN.reduce((t, [re, code]) => t.replace(re, code), String(text));
const SIGNS = { "₺": "TRY", "₹": "INR", "¥": "JPY", "₩": "KRW", "₪": "ILS", "₽": "RUB", "zł": "PLN", kr: "kr", rmb: "CNY", "€": "EUR", "£": "GBP", "$": "USD", "us$": "USD", "₨": "PKR", "﷼": "SAR" };
/** The three-letter code of a currency sign or word. */
export function currencyCode(sign) {
  const s = String(sign).toLowerCase().replace(/\s/g, "").replace(/\.$/, "");
  return SIGNS[s] || (/^(eur|euro)/.test(s) ? "EUR" : /^(gbp|pound)/.test(s) ? "GBP" : /^(aed|dirham)/.test(s) ? "AED" : /^(sar|riyal|saudi)/.test(s) ? "SAR" : /^(pkr|rs|rupee)/.test(s) ? "PKR"
    : /^(usd|usdollar|dollar|u\.s\.)/.test(s) ? "USD" : s.toUpperCase());
}

const scaleOf = (word) => /^(b|mrd)/i.test(word) ? 1e9 : /^m/i.test(word) ? 1e6 : /^cr/i.test(word) ? 1e7 : /^la/i.test(word) ? 1e5 : 1e3;
/** An amount without its currency words and signs, percent sign and spaces. */
const bare = (v) => String(v).replace(/pkr|usd|gbp|aed|eur(?:os?)?|sar(?![a-z])|us(?=\$)|\brs\b\.?|\b(?:dollars?|pounds?|sterling|dirhams?|rupees?|riyals?)\b|د\.إ\.?|[$£₨€﷼%\s'’]/gi, "");

/** A code of three capital letters beside a number that the lists above do not know ("MMK 1,250") is a currency too, never the one on screen. */
const strange = (text) => /(?:^|[\s\d"(])(?!VAT|NET|TAX|INC|EXC|TB[ACD]|MIO|MLN|MRD|TSD|EST|MAX|MIN|AVG|QTY)([A-Z]{3})(?=$|[\s\d").])/.exec(text)?.[1];
/**
 * What a cell says about its amount beside the number itself: { currency, scale, down, text }.
 * scale: 1e6 for "1.2m"; down: a number format that hides thousands (#,##0,) shows a number 1,000 times smaller than it is.
 */
export function amountCell(cell) {
  if (!cell) return {};
  if (typeof cell.v === "number") {
    const format = withCodes(cell.z ?? ""), plain = format.replace(/\[\$([^\]-]*)[^\]]*\]/g, "$1");
    const locale = /\[\$([^\]-]+)/.exec(format)?.[1].trim(), other = OTHER.exec(locale || plain);
    const known = KNOWN.find(([, re]) => re.test(locale || plain))?.[0];
    const tail = /[0#?](,*)(k|m|mm|mn|mln|mio|bn|mrd)?\.?$/i.exec(plain.split(";")[0].replace(/[_*]./g, "").replace(/["\\\s]|usd|gbp|aed|pkr|eur|sar|us(?=\$)|[$£₨€﷼]/gi, ""));
    return { currency: known || (other ? currencyCode(other[1] || other[2]) : locale ? currencyCode(locale) : strange(plain.replace(/\[[^\]]*\]/g, "")) || null),
      scale: tail?.[2] ? scaleOf(tail[2]) / 1e3 ** tail[1].length : null, down: tail && !tail[2] ? 1e3 ** tail[1].length : 1 };
  }
  const said = withCodes(cell.v), other = OTHER.exec(said);
  const odd = !other && /\d/.test(said) && !KNOWN.some(([, re]) => re.test(said)) && /^\s*\(?[A-Z]{3}\s*[-\d.,\s]+\)?\s*$|^\s*[-\d.,\s]+[A-Z]{3}\s*$/.test(said) ? strange(said.replace(/(\d)([A-Z])/, "$1 $2").replace(/([A-Z])(\d)/, "$1 $2")) : null;
  let text = bare(other ? said.replace(other[1] || other[2], "") : odd ? said.replace(odd, "") : said).replace(/\/-$/, "");
  const minus = /^\((.*)\)$/.exec(text);                          // accountants write a minus as (1,250)
  if (minus) text = "-" + minus[1];
  const scaled = /^([-+]?[\d.,]*\d)(k|thousands?|tsd|m|mm|mn|mln|mio|mill|millions?|mrd|bn|billions?|lakhs?|lacs?|crores?|cr)\.?$/i.exec(text);
  return { currency: KNOWN.find(([, re]) => re.test(said))?.[0] || (other ? currencyCode(other[1] || other[2]) : odd || null), scale: scaled ? scaleOf(scaled[2]) : null, text: scaled ? scaled[1] : text };
}

/**
 * A number written as text; "" when the cell is empty, null when it is no number.
 * decimalComma: the file writes 1.234,5. whole: amounts are whole units, so "45.000" can only be forty-five thousand.
 */
export function readNumber(text, decimalComma = false, whole = false) {
  let t = bare(text);
  if (t === "" || t === "-") return "";
  if (whole && /^[-+]?[1-9]\d{0,2}[.,]\d{3}$/.test(t)) return +t.replace(/[.,]/, "");
  const comma = t.lastIndexOf(","), dot = t.lastIndexOf(".");
  const english = /^[-+]?\d{1,3}(,\d{2,3})*,\d{3}(\.\d*)?$/, european = /^[-+]?\d{1,3}(\.\d{3})+(,\d*)?$/;
  if (comma >= 0 && dot >= 0) {
    if (comma > dot) { if (!european.test(t)) return null; t = t.replace(/\./g, "").replace(",", "."); }
    else { if (!english.test(t)) return null; t = t.replace(/,/g, ""); }
  } else if (comma >= 0) {
    if (t.indexOf(",") === comma && (decimalComma || !/^[-+]?[1-9]\d{0,2},\d{3}$/.test(t))) t = t.replace(",", ".");
    else if (english.test(t)) t = t.replace(/,/g, "");
    else return null;
  } else if (dot >= 0 && (t.indexOf(".") !== dot || (decimalComma && /^[-+]?[1-9]\d{0,2}\.\d{3}$/.test(t)))) {
    if (!european.test(t)) return null;
    t = t.replace(/\./g, "");
  }
  return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? +t : null;
}

/** Do these texts write their decimals with a comma? Only when some can be read that way alone, and none the other way alone. */
export const writesDecimalComma = (texts) =>
  texts.some((t) => /^[-+]?(\d+,(\d{1,2}|\d{4,})|0,\d+|\d{1,3}(\.\d{3})+,\d+|\d{1,3}(\.\d{3}){2,})$/.test(t)) &&
  !texts.some((t) => /^[-+]?(\d+\.(\d{1,2}|\d{4,})|0\.\d+|\d{1,3}(,\d{2,3})+\.\d+|\d{1,3}(,\d{2,3}){2,})$/.test(t));

// ── units in headings and in lines above the table ──
const CUR = "(usd|us ?\\$|us dollars?|dollars?|\\$|gbp|£|aed|pkr|rs\\.?|₨|euros?|eur|€|sar|riyals?|﷼)?", MUL = "(millions?|mln|mio|mn|mill?|mm?|thousands?|k|lakhs?|lacs?|crores?|['’‘]?000['’‘]?s?)?";
const UNIT = new RegExp(`^(?:all )?(?:amounts? )?(?:in )?${CUR}[ ,./-]*(?:in )?${MUL}(?: of)?[ ,./-]*${CUR}$`, "i");
/** "USD thousands", "$m", "'000", "in millions" → { currency, scale } or null. */
function unitWords(text) {
  const m = UNIT.exec(text.trim()), cur = m && (m[1] || m[3]);
  return m && (cur || m[2]) && !(m[1] && m[3]) ? { currency: cur ? currencyCode(cur) : null, scale: m[2] ? scaleOf(m[2]) : null } : null;
}
/** "Budget (USD) '000" → { name: "Budget", currency: "USD", scale: 1000 }; null when the heading names no unit. */
export function splitUnit(heading) {
  let name = heading, currency = null, scale = null;
  for (;;) {
    const inBrackets = /^(.+?) ?[([]([^()[\]]+)[)\]]$/.exec(name), words = name.split(" ");
    let unit = inBrackets && unitWords(inBrackets[2]), rest = inBrackets?.[1];
    for (let n = Math.min(5, words.length - 1); n > 0 && !unit; n--) { unit = unitWords(words.slice(-n).join(" ")); rest = words.slice(0, -n).join(" "); }
    if (!unit || (unit.currency && currency) || (unit.scale && scale)) break;
    name = rest.replace(/[ ,:–-]+$/, "");
    currency ??= unit.currency; scale ??= unit.scale;
  }
  return name === heading ? null : { name, currency, scale: scale || 1 };
}
const FOREIGN_HEAD = new RegExp(`^(.+?)[ ,:–-]*(?:\\bin )?[([]? ?(${CODES}|eur|euros?|€|try|[₺₹¥₩₪₽])(?: ?(m|mn|mln|mio|millions?|k|thousands?|['’]?0{3}s?|lakhs?|lacs?|crores?|cr))?\\.? ?[)\\]]?$`, "i");
/** "Budget (CHF m)" → { name: "Budget", currency: "CHF", scale: 1e6 }: a currency the demo has no rate for. */
export function foreignUnit(heading) {
  const m = FOREIGN_HEAD.exec(heading);
  return m ? { name: m[1], currency: currencyCode(m[2]), scale: m[3] ? scaleOf(m[3]) : 1 } : null;
}

const LINE = (() => {
  const cur = "(usd|us ?\\$|u\\.s\\. dollars?|us dollars?|dollars?|\\$|gbp|£|pounds? sterling|pounds?|aed|dirhams?|pkr|rs\\.?|₨|rupees?|euros?|eur|€|sar|(?:saudi )?riyals?|" + CODES + ")";
  const mul = "(millions?|mln|mio|thousands?|['’‘]?000['’‘]?s?)", start = "(?:^|[\\s([:,;–-])", end = "(?=$|[\\s)\\].,;:])";
  const what = "(?:amounts?|figures?|values?|numbers?|budgets?|costs?|sums?|prices?|money|currency|units?|all)";
  return [
    [new RegExp(start + cur + " ?\\(?(?:in )?(millions?|mln|mio|mn|mm|m|thousands?|k|['’‘]?000['’‘]?s?)" + end, "i"), 1, 2],
    [new RegExp("(?:^|[^\\d.,\\s]\\s+|[(\\[:;–-]\\s*)(millions?|mln|mio|mn|m|thousands?|k|['’‘]?000['’‘]?s?)(?: of)? " + cur + end, "i"), 2, 1],
    [new RegExp("(?:^|[(\\[]|\\b" + what + "\\b[^.]*\\s)in (?:[a-z€]{1,5} )?" + mul + end, "i"), 0, 1],
    [new RegExp("\\b" + what + "\\b[^.]*(?:\\bin (?:whole |full |actual )?|[:=] ?)" + cur + end, "i"), 1, 0],
    [new RegExp("^[(\\[]?in " + cur + "[)\\]]?\\.?$", "i"), 1, 0]];
})();
/** A line above the table that sets the unit ("All figures in USD thousands") → { said, currency, scale } or null. */
export function unitLine(text) {
  const s = String(text).replace(/\s+/g, " ").trim(), read = withCodes(s);
  if (s.length > 160) return null;
  for (const [re, c, m] of LINE) {
    const hit = re.exec(read);
    if (hit) return { said: s.slice(0, 70), currency: c ? currencyCode(hit[c]) : null, scale: m ? (/^m/i.test(hit[m]) ? 1e6 : 1e3) : null };
  }
  return null;
}

// ── lines with totals ──
export const isTotal = (v) => /^(grand |sub ?|overall )?totals?$|^(sum|(gesamt|zwischen)?summe|gesamt|insgesamt)$/i.test(String(v ?? "").replace(/\([^)]*\)|\b(all|projects?|amounts?|budgets?|costs?|capex|usd|gbp|aed|eur|pkr|million|m)\b|[\d.,:=-]/gi, "").replace(/\s+/g, " ").trim());
// What may stand behind "Total" in a line that is nothing but a total: "Total capital programme FY 27", "Total Phase 2 (USD)".
const PLAIN_TOTAL = /^(?:overall |net |project |programme |program |portfolio )?totals?(?:[ ,:–-]+(?:all|the|of|for|and|capital|capex|projects?|programmes?|programs?|portfolio|plan(?:ned)?|budgets?|costs?|amounts?|values?|spend|spent|expenditure|funding|investments?|works|schemes?|approved|requested|recommended|released|committed|fy|financial|fiscal|year|usd|gbp|aed|eur|pkr|sar|excl|incl|vat|(?:phase|section|area|region|group|lot|block|stage|part|category|page|sheet) [\w-]{1,12}|[\d./()-]+))*[ .:]*$/i;
/**
 * What makes a row a line with totals ("Total", "Sub-total Phase 1", "Total for Westfield"), or "". A project named "Total Station T-5"
 * with its own ID is none. bare: the row holds nothing but amounts beside this text; adds: they are the sum of the rows above it.
 */
export function totalsLine(code, name, bare = false, adds = false) {
  const [c, n] = [code, name].map((v) => String(v ?? "").trim()), said = [c, n].filter((v) => v && v !== "-" && v !== "–");
  if (isTotal(c)) return c;
  if (isTotal(n) && !(/[a-z]/i.test(c) && /\d/.test(c))) return n;
  if (said.length !== 1) return "";
  if (/\btotals?$|^((sub|grand)[ -]?)?totals? (for|of)\b|^(sub|grand)[ -]?totals?\b/i.test(said[0])) return said[0];
  return bare && (adds || PLAIN_TOTAL.test(said[0]) || /^(overall|average|mean|balance|variance|difference|check ?sum|\d+ (projects?|schemes?|items?|rows?))$/i.test(said[0])) ? said[0] : "";
}
