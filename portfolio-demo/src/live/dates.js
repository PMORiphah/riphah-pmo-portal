// Dates as people write them, as yyyy-mm-dd: 2026-07-01, 1/7/2026, 07/01/2026 (month first when the file shows it), 1 Jul 26,
// July 1, 2026, 01.07.2026, Excel's day numbers, "Jul 2026", "Q3 2026" (a start takes the first day, a finish the last).

const MONTHS = { jan: 1, feb: 2, mar: 3, mär: 3, mrz: 3, apr: 4, may: 5, mai: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, dez: 12 };
const monthOf = (word) => MONTHS[word.toLowerCase().slice(0, 3)] || 0;
const DAY = 864e5, iso = (ms) => new Date(ms).toISOString().slice(0, 10);

function make(year, month, day) {
  if (year < 100) year += year < 80 ? 2000 : 1900;
  const d = new Date(Date.UTC(year, month - 1, day));
  return year > 1899 && year < 2200 && d.getUTCMonth() === month - 1 && d.getUTCDate() === day ? iso(d.getTime()) : null;
}
const lastDay = (year, month) => make(year, month, new Date(Date.UTC(year < 100 ? year + 2000 : year, month, 0)).getUTCDate());

/**
 * A cell as a date: "" when empty, null when it can't be read. Options: dayFirst (1/7 is 1 July), from1904 (Excel for Mac's old day
 * numbers), finish (a month or a quarter counts to its end). `rough` is called when only a month or a quarter was given.
 */
export function readDate(value, { dayFirst = true, from1904 = false, finish = false, rough } = {}) {
  if (value == null) return "";
  const t = String(value).trim().replace(/(\d{2}|[a-z]),?[ T]+\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?( ?[ap]m)?( ?(Z|[-+]\d\d:?\d\d))?$/i, "$1")   // a time of day behind the date
    .replace(/^(mon|tue|wed|thu|fri|sat|sun)[a-z]*[,.]? +/i, "");
  if (!t) return "";
  let m;
  if ((m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/.exec(t))) return make(+m[1], +m[2], +m[3]);
  if ((m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/.exec(t))) return dayFirst ? make(+m[3], +m[2], +m[1]) : make(+m[3], +m[1], +m[2]);
  if ((m = /^(\d{1,2})(?:st|nd|rd|th)?\.?[-\s/]+([a-zä]{3})[a-zä]*\.?[-\s/,]+(\d{4}|\d{2})$/i.exec(t)) && monthOf(m[2])) return make(+m[3], monthOf(m[2]), +m[1]);
  if ((m = /^([a-zä]{3})[a-zä]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/i.exec(t)) && monthOf(m[1])) return make(+m[3], monthOf(m[1]), +m[2]);
  if (/^\d{5}(\.\d+)?$/.test(t)) {
    const n = Math.floor(+t + 1e-9) + (from1904 ? 1462 : 0);
    if (n > 20000 && n < 80000) return iso(Date.UTC(1899, 11, 30) + n * DAY);
  }
  // only a month or a quarter
  let from = 0, to = 0, year = 0;
  if ((m = /^([a-zä]{3})[a-zä]*\.?[-\s/,'’]*(\d{4}|\d{2})$/i.exec(t)) && monthOf(m[1])) { from = to = monthOf(m[1]); year = +m[2]; }
  else if ((m = /^(\d{1,2})[-/.](\d{4})$/.exec(t)) && +m[1] >= 1 && +m[1] <= 12) { from = to = +m[1]; year = +m[2]; }
  else if ((m = /^(\d{4})[-/.](\d{1,2})$/.exec(t)) && +m[2] >= 1 && +m[2] <= 12) { from = to = +m[2]; year = +m[1]; }
  else if ((m = /^(?:q([1-4])[-\s/,'’]*(\d{4}|\d{2})|(\d{4})[-\s/]*q([1-4]))$/i.exec(t))) { const q = +(m[1] || m[4]); from = q * 3 - 2; to = q * 3; year = +(m[2] || m[3]); }
  if (!from) return null;
  rough?.();
  return finish ? lastDay(year < 100 ? year + 2000 : year, to) : make(year, from, 1);
}

/**
 * Does the file write the day first? Yes unless it holds a date that can only be month first, and none that can only be day first.
 * open: an example that could be read both ways, when nothing in the file settles it ("03/04/2026").
 */
export function dateOrder(texts) {
  const parts = texts.map((t) => /^\s*(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/.exec(t)).filter(Boolean), day = parts.some((p) => +p[1] > 12), month = parts.some((p) => +p[2] > 12);
  return { dayFirst: day || !month, open: day || month ? null : parts.find((p) => p[1] !== p[2])?.[0].trim() || null };
}
/** "2026-27", "FY2026/27", "FY 2026-2027" → "FY 26-27", as the portal writes a fiscal year; anything else stays as it is. */
export function fiscalYear(text) {
  const t = String(text ?? "").trim(), m = /^(?:fy|financial year|fiscal year)? ?(?:20)?(\d{2}) ?[-/–] ?(?:20)?(\d{2})$/i.exec(t);
  return m && +m[2] === (+m[1] + 1) % 100 ? `FY ${m[1]}-${m[2]}` : t;
}
