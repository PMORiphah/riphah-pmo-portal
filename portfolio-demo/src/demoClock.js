// Portfolio demo: the page's calendar is fixed to the demo's day (the fictional data is "as of" that day),
// so ages, deadlines, "overdue" and the fiscal year read the same whenever the demo is opened.
// The time of day is the visitor's own and keeps running, held between 00:30 and 21:48 of the demo's day in the portal's own time zone
// (UTC+5, which its pages use for "today"): so no visitor, wherever they are, sees the day before or after.
export function setDemoDay(isoDay) {
  const Real = Date;
  window.__REAL_NOW__ = () => Real.now();   // analytics timestamps use the real time
  const now = new Real();
  const [y, m, d] = isoDay.split("-").map(Number);
  const local = new Real(y, m - 1, d).getTime() - new Real(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const starts = Real.UTC(y, m - 1, d) - 5 * 36e5, would = Real.now() + local;
  const offset = local + Math.max(starts + 18e5, Math.min(starts + 7848e4, would)) - would;
  if (!offset) return;
  class DemoDate extends Real {
    constructor(...a) { if (a.length === 0) super(Real.now() + offset); else super(...a); }
    static now() { return Real.now() + offset; }
  }
  // Date("…") without new returns a string of "now" in the real Date; keep that behaviour.
  const Wrapped = new Proxy(DemoDate, { apply: () => new DemoDate().toString() });
  globalThis.Date = Wrapped;
}
