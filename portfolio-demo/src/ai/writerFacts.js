// The fact check of the portal's Enhance button (supabase/functions/enhance-text/check.ts), the same rules in the page:
// a figure, date, code or address may neither change nor appear nor get lost.
const CODE = /\b[A-Z]{2}\.\d{6}-\d{2}\b/g, EMAIL = /\b[\w.+-]+@[\w-]+\.[\w.]+\b/g, NUM = /\d[\d,]*(?:\.\d+)?/g;
const norm = (s) => s.replace(/,/g, "").replace(/^0+(\d)/, "$1").replace(/\.0+$/, "");

/** The facts a text states: codes, addresses and numbers (commas and leading zeros ignored). */
export function facts(text) {
  const out = new Set();
  let t = String(text || "").replace(/\b([a-z]{2})(?=\.\d{6}-\d{2}\b)/gi, (x) => x.toUpperCase());
  for (const m of t.match(CODE) ?? []) out.add("code:" + m);
  for (const m of t.match(EMAIL) ?? []) out.add("mail:" + m.toLowerCase());
  t = t.replace(CODE, " ").replace(EMAIL, " ");
  for (const m of t.match(NUM) ?? []) out.add("n:" + norm(m));
  return out;
}
/** Compares the new text with the original; an instruction may bring facts of its own. */
export function checkFacts(original, enhanced, instruction = "") {
  const src = facts(original), allowed = new Set([...src, ...facts(instruction)]), got = facts(enhanced);
  const added = [...got].filter((k) => !allowed.has(k)), dropped = [...src].filter((k) => !got.has(k));
  return { ok: !added.length && !dropped.length, added, dropped };
}
/** No quotation marks around the text, no Markdown, single spaces; a title on one line without a full stop. */
export function tidy(text, field) {
  let t = String(text || "").trim();
  if (/^["“][^"“”]*["”]$/.test(t)) t = t.slice(1, -1).trim();
  t = t.replace(/\*\*(.+?)\*\*/g, "$1").replace(/__(.+?)__/g, "$1");
  if (field === "title") t = t.replace(/\s*\n+\s*/g, " ").replace(/[.]+$/, "");
  return t.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}
