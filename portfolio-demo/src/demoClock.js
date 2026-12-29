// Portfolio demo: the page's calendar is fixed to the demo's day (the fictional data is "as of" that day),
// so ages, deadlines, "overdue" and the fiscal year read the same whenever the demo is opened.
// The time of day runs with the visitor's clock but starts between 08:00 and 09:00 UTC: only then is it the same day for the portal
// (which counts days in UTC+5: the briefing, "due today") and for visitors from California to Sydney,
// and the last readings of the data (07:50 UTC) are always less than an hour or so old.
// It runs on over a reload, so what is done later is later.
export function setDemoDay(isoDay) {
  const Real = Date, KEY = "cpp-demo-clock";
  window.__REAL_NOW__ = () => Real.now();   // analytics timestamps use the real time
  const H = 3600000, now = Real.now(), from = Real.parse(`${isoDay}T08:00:00Z`); let start = from + (now % H);
  try { const last = Number(localStorage.getItem(KEY)); if (last > from && last < from + 2.5 * H) start = last + 1000; } catch { /* no storage: this page only */ }
  const offset = start - now;
  class DemoDate extends Real {
    constructor(...a) { if (a.length === 0) super(Real.now() + offset); else super(...a); }
    static now() { return Real.now() + offset; }
  }
  // Date("…") without new returns a string of "now" in the real Date; keep that behaviour.
  const Wrapped = new Proxy(DemoDate, { apply: () => new DemoDate().toString() });
  globalThis.Date = Wrapped;
  const keep = () => { try { localStorage.setItem(KEY, String(Wrapped.now())); } catch { /* the same */ } };
  keep(); setInterval(keep, 15000); addEventListener("pagehide", keep);
}
