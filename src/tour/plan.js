// The shape of a tour: its parts, its length, and where a person was when a new look reloaded the page.

export const STAY_KEY = "pmo-tour-at";

/** A name stays on one line. */
export const whole = (name) => name.replace(/ /g, "\u00a0");

/** The named parts, in order: [{ name, from, to }]. */
export function partsOf(steps) {
  const out = [];
  steps.forEach((s, i) => { const p = out[out.length - 1]; if (p?.name === s.section) p.to = i; else out.push({ name: s.section, from: i, to: i }); });
  return out;
}

// How long each tour takes at a relaxed pace (200 words a minute, and the walk to each place). scripts/check/tour.cjs measures the
// steps against these words.
export const LENGTH = { guest: "about three and a half minutes", manager: "about three minutes", phone: "about two minutes" };

/** The step to go on with after a reload, if it was a moment ago. */
export function staying() {
  try { const v = JSON.parse(sessionStorage.getItem(STAY_KEY) || "null"); return v && Date.now() - v.at < 90000 ? v.id : null; } catch { return null; }
}
