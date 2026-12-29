// "This week", "in September", "since 1 October", "the last 10 days", "FY 25-26": the days a question means.
import { MONTHS, NUMBERS, addDays, capital, daysBetween, todayIso, when } from "./say.js";

const M = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const monthNo = (w) => MONTHS.findIndex((m) => m.startsWith(w.toLowerCase().slice(0, 3)));
const iso = (y, m, d) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
const NUM = "(\\d{1,3}|" + Object.keys(NUMBERS).join("|") + ")";
const num = (w) => (/^\d+$/.test(w) ? Number(w) : NUMBERS[w.toLowerCase()]);
/** The financial year a day falls in, as its first calendar year: 15 Oct 2026 → 2026. */
export const yearOf = (day) => (+day.slice(5, 7) >= 7 ? +day.slice(0, 4) : +day.slice(0, 4) - 1);
export const yearLabel = (y) => `FY ${y}-${String((y + 1) % 100).padStart(2, "0")}`;

/**
 * The span of time in a text: { from, to, label, unit, past, words } or null. `label` completes a sentence ("this week",
 * "in October", "since 1 October"); `past` = it lies before today. A month without a year is the one of this financial year,
 * or, with ahead = false, the last one that has begun.
 */
export function findPeriod(text, { ahead = true } = {}) {
  const t = ` ${String(text || "").toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ")} `, today = todayIso(), y0 = yearOf(today);
  const out = (from, to, label, unit, words) => ({ from, to, label, unit, past: from <= today && (to <= today || unit === "since"), begun: from <= today, words: words || "" });
  const monday = addDays(today, -((new Date(today + "T12:00:00Z").getUTCDay() + 6) % 7));
  const monthAt = (m, y) => { let year = y; if (year == null) { year = m >= 6 ? y0 : y0 + 1; if (!ahead && iso(year, m, 1) > today) year -= 1; } return [iso(year, m, 1), iso(year, m + 1, 0), year]; };
  const dayAt = (d, w, y) => { const m = monthNo(w); if (y) return iso(+y, m, +d); const year = m >= 6 ? y0 : y0 + 1, a = iso(year, m, +d); return !ahead && a > today ? iso(year - 1, m, +d) : a; };
  let m;
  const day = `(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${M}(?:,? (20\\d\\d))?`;
  if ((m = new RegExp(`\\b(?:between|from) ${day} (?:and|to|until|till) ${day}`).exec(t))) { const a = dayAt(m[1], m[2], m[3]), b = dayAt(m[4], m[5], m[6]); return out(a, b, `between ${when(a)} and ${when(b)}`, "span", m[0]); }
  if ((m = new RegExp(`\\b(?:between|from) (\\d{1,2})(?:st|nd|rd|th)? (?:and|to|until|till) ${day}`).exec(t))) { const a = dayAt(m[1], m[3], m[4]), b = dayAt(m[2], m[3], m[4]); return out(a, b, `between ${when(a)} and ${when(b)}`, "span", m[0]); }
  if ((m = new RegExp(`\\b(?:between|from) ${M} (?:and|to|until|till) ${M}`).exec(t))) { const a = monthAt(monthNo(m[1])), b = monthAt(monthNo(m[2])); return out(a[0], b[1], `from ${capital(MONTHS[monthNo(m[1])])} to ${capital(MONTHS[monthNo(m[2])])}`, "span", m[0]); }
  if ((m = new RegExp(`\\b(since|after|from) ${day}`).exec(t))) { const a = dayAt(m[2], m[3], m[4]); return out(m[1] === "after" ? addDays(a, 1) : a, today, `since ${when(a)}`, "since", m[0]); }
  if ((m = new RegExp(`\\b(by|before|until|till|up to) (?:the )?(?:end of )?${day}`).exec(t))) { const a = dayAt(m[2], m[3], m[4]); return out(iso(y0, 6, 1), a, `by ${when(a)}`, "by", m[0]); }
  if ((m = new RegExp(`\\b(?:on )?${day}`).exec(t))) { const a = dayAt(m[1], m[2], m[3]); return out(a, a, `on ${when(a)}`, "day", m[0]); }
  if ((m = new RegExp(`\\b(?:on )?${M} (\\d{1,2})(?:st|nd|rd|th)?(?!\\d)(?:,? (20\\d\\d))?`).exec(t))) { const a = dayAt(m[2], m[1], m[3]); return out(a, a, `on ${when(a)}`, "day", m[0]); }
  if ((m = /\b(20\d\d)-(\d\d)-(\d\d)\b/.exec(t))) return out(m[0], m[0], `on ${when(m[0])}`, "day", m[0]);
  if ((m = new RegExp(`\\b(?:last|past|previous|recent) ${NUM} (day|week|month)s?\\b`).exec(t))) { const n = num(m[1]) * { day: 1, week: 7, month: 30.44 }[m[2]]; return out(addDays(today, -Math.round(n)), today, `in the last ${m[1]} ${m[2]}s`.replace(/ 1 (\w+)s$/, " $1"), "since", m[0]); }
  if ((m = new RegExp(`\\b(?:next|coming|following|within|in) (?:the )?(?:next |coming )?${NUM} (day|week|month)s?\\b`).exec(t))) { const n = num(m[1]) * { day: 1, week: 7, month: 30.44 }[m[2]]; return out(today, addDays(today, Math.round(n)), `in the next ${m[1]} ${m[2]}s`.replace(/ 1 (\w+)s$/, " $1"), "next", m[0]); }
  if ((m = /\b(today|tonight)('s)?\b/.exec(t))) return out(today, today, "today", "day", m[0]);
  if ((m = /\byesterday('s)?\b/.exec(t))) return out(addDays(today, -1), addDays(today, -1), "yesterday", "day", m[0]);
  if ((m = /\btomorrow('s)?\b/.exec(t))) return out(addDays(today, 1), addDays(today, 1), "tomorrow", "day", m[0]);
  if ((m = /\b(this|current|last|past|previous|next|coming) week('s|end)?\b/.exec(t))) {
    if (/this|current/.test(m[1])) return out(monday, addDays(monday, 6), "this week", "week", m[0]);
    if (/next|coming/.test(m[1])) return out(addDays(monday, 7), addDays(monday, 13), "next week", "week", m[0]);
    return out(addDays(monday, -7), addDays(monday, -1), "last week", "week", m[0]);
  }
  if ((m = /\b(this|current|last|past|previous|next|coming) month('s)?\b/.exec(t))) {
    const n = /this|current/.test(m[1]) ? 0 : /next|coming/.test(m[1]) ? 1 : -1, y = +today.slice(0, 4), mo = +today.slice(5, 7) - 1 + n;
    return out(iso(y, mo, 1), iso(y, mo + 1, 0), n ? (n > 0 ? "next month" : "last month") : "this month", "month", m[0]);
  }
  if ((m = /\b(this|current|last|past|previous|next|coming) quarter('s)?\b/.exec(t))) {
    const n = /this|current/.test(m[1]) ? 0 : /next|coming/.test(m[1]) ? 1 : -1, q = Math.floor((+today.slice(5, 7) - 1) / 3) + n, y = +today.slice(0, 4);
    return out(iso(y, q * 3, 1), iso(y, q * 3 + 3, 0), n ? (n > 0 ? "next quarter" : "last quarter") : "this quarter", "quarter", m[0]);
  }
  if ((m = /\b(?:in |during )?(?:the )?(?:(first|second|third|fourth|last|1st|2nd|3rd|4th) quarter|q([1-4]))(?: of| in)? (20\d\d)\b/.exec(t))) { const n = m[2] ? +m[2] : { first: 1, "1st": 1, second: 2, "2nd": 2, third: 3, "3rd": 3 }[m[1]] || 4; return out(iso(+m[3], n * 3 - 3, 1), iso(+m[3], n * 3, 0), `in the ${["first", "second", "third", "last"][n - 1]} quarter of ${m[3]}`, "quarter", m[0]); }
  if ((m = /\bfy ?(?:20)?(\d\d) ?[-/–] ?(?:20)?(\d\d)\b|\bfinancial year (?:20)?(\d\d)(?: ?[-/–] ?(?:20)?(\d\d))?\b|\b(?:20)?(\d\d)-(\d\d)\b(?!-)/.exec(t))) { const y = 2000 + Number(m[1] || m[3] || m[5]); return out(iso(y, 6, 1), iso(y + 1, 5, 30), `in ${yearLabel(y)}`, "year", m[0]); }
  if ((m = /\b(this|current|last|past|previous|next) (?:financial |fiscal )?year('s)?\b/.exec(t))) { const y = y0 + (/this|current/.test(m[1]) ? 0 : /next/.test(m[1]) ? 1 : -1); return out(iso(y, 6, 1), iso(y + 1, 5, 30), y === y0 ? "this financial year" : `in ${yearLabel(y)}`, "year", m[0]); }
  if ((m = new RegExp(`\\b(since|after|from) (?:the (?:start|beginning) of )?${M}(?: (20\\d\\d))?\\b`).exec(t))) { const [a] = monthAt(monthNo(m[2]), m[3] && +m[3]); return out(a, today, `since ${when(a)}`, "since", m[0]); }
  if ((m = new RegExp(`\\b(by|before|until|till) (?:the )?(?:end of )?${M}(?: (20\\d\\d))?\\b`).exec(t))) { const [a, b] = monthAt(monthNo(m[2]), m[3] && +m[3]), end = m[1] === "before" ? addDays(a, -1) : b; return out(iso(y0, 6, 1), end, `by ${when(end)}`, "by", m[0]); }
  // "may" is a month only where a month can stand.
  if ((m = new RegExp(`\\b(in|during|of|for|this|last|next|late|early|end of|on)? ?${M}(?: (20\\d\\d))?('s)?\\b`).exec(t)) && !(/^may$/.test(m[2]) && !m[1] && !m[3])) { const [a, b] = monthAt(monthNo(m[2]), m[3] && +m[3]); return out(a, b, `in ${capital(MONTHS[monthNo(m[2])])}${yearOf(a) === y0 && !m[3] ? "" : " " + a.slice(0, 4)}`, "month", m[0]); }
  if ((m = /\b(?:in|during|of|for|from|since) (20[12]\d)\b/.exec(t))) return /since|from/.test(m[0]) ? out(`${m[1]}-01-01`, today, `since ${m[1]}`, "since", m[0]) : out(`${m[1]}-01-01`, `${m[1]}-12-31`, `in ${m[1]}`, "calendar", m[0]);
  if ((m = /\b(recently|lately|latest|newest|these days|of late|just now|new)\b/.exec(t))) return out(addDays(today, -14), today, "in the last 14 days", "recent", m[0]);
  return null;
}
export { daysBetween };
