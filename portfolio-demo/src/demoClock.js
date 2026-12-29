// Portfolio demo: the page's calendar is fixed to the demo's day (the fictional data is "as of" that day),
// so ages, deadlines, "overdue" and the fiscal year read the same whenever the demo is opened.
// The time of day runs with the visitor's clock but starts between 08:00 and 09:00 UTC: the middle of the office's day, and
// the last readings of the data (07:50 UTC) are always less than an hour or so old.
// It runs on over a reload, so what is done later is later.
//
// The office's clock is UTC+5 for everybody who looks at the demo. Half of the portal's pages say the time there and half in the
// visitor's own zone: for somebody in New York one event stood at two different times, and a date without a time could move by a day.
const H = 3600000, ZONE = 5 * H, NAME = "Asia/Karachi";
const DATE_ONLY = /^\s*\d{4}(-\d{2}(-\d{2})?)?\s*$/, HAS_ZONE = /(?:Z|GMT|UTC|T\d{2}[\d:.]*[+-]\d{2}:?\d{2}|\d{2}:\d{2}[\d:.]*\s?[+-]\d{2}(?::?\d{2})?)\s*(?:\(.*\))?\s*$/i;

export function setDemoDay(isoDay) {
  const Real = Date, KEY = "cpp-demo-clock";
  window.__REAL_NOW__ = () => Real.now();   // analytics timestamps use the real time
  const now = Real.now(), from = Real.parse(`${isoDay}T08:00:00Z`); let start = from + (now % H);
  try { const last = Number(localStorage.getItem(KEY)); if (last > from && last < from + 2.5 * H) start = last + 1000; } catch { /* no storage: this page only */ }
  const offset = start - now;
  // "2026-10-15T09:00" without a zone is the office's nine o'clock, wherever the visitor is.
  const parse = (s) => {
    const t = Real.parse(s); if (Number.isNaN(t) || DATE_ONLY.test(s) || HAS_ZONE.test(s)) return t;
    const d = new Real(t); return Real.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()) - ZONE;
  };
  class DemoDate extends Real {
    constructor(...a) {
      if (a.length === 0) super(Real.now() + offset);
      else if (a.length > 1) super(Real.UTC(...a) - ZONE);
      else super(typeof a[0] === "string" ? parse(a[0]) : a[0]);
    }
    static now() { return Real.now() + offset; }
    static parse(s) { return parse(String(s)); }
    getTimezoneOffset() { return -ZONE / 60000; }
    toString() { return wall(this).toString().replace(/GMT.*$/, "GMT+0500"); }
    toDateString() { return wall(this).toDateString(); }
    toTimeString() { return wall(this).toTimeString().replace(/GMT.*$/, "GMT+0500"); }
  }
  const there = (d) => new Real(d.getTime() + ZONE);                     // its UTC parts are the office's parts
  const wall = (d) => { const t = there(d); return new Real(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes(), t.getUTCSeconds()); };
  const add = (name, f) => Object.defineProperty(DemoDate.prototype, name, { value: f, writable: true, configurable: true });
  for (const p of ["FullYear", "Month", "Date", "Day", "Hours", "Minutes", "Seconds", "Milliseconds"]) add("get" + p, function () { return there(this)["getUTC" + p](); });
  for (const p of ["FullYear", "Month", "Date", "Hours", "Minutes", "Seconds", "Milliseconds"]) add("set" + p, function (...v) { const t = there(this); t["setUTC" + p](...v); return this.setTime(t.getTime() - ZONE); });
  // "Sept" is what some browsers write in British English; the portal's own dates say "Sep".
  for (const f of ["toLocaleString", "toLocaleDateString", "toLocaleTimeString"]) add(f, function (l, o) { return Real.prototype[f].call(this, l, o?.timeZone ? o : { ...o, timeZone: NAME }).replace(/\bSept\b/, "Sep"); });
  // Date("…") without new returns a string of "now" in the real Date; keep that behaviour.
  const Wrapped = new Proxy(DemoDate, { apply: () => new DemoDate().toString() });
  globalThis.Date = Wrapped;
  const keep = () => { try { localStorage.setItem(KEY, String(Wrapped.now())); } catch { /* the same */ } };
  keep(); setInterval(keep, 15000); addEventListener("pagehide", keep);
}
