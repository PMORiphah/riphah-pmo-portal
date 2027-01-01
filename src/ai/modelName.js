/** Model id → the name shown on every AI surface ("Claude Opus 5.6", "Gemini 3.5 Flash Lite"), without the key or the version of the checks that
 *  some ids carry. "code" → "Portal figures", "cache" → "Saved reading". */
export function aiModelLabel(model) {
  const m = String(model || "").trim();
  if (!m) return "";
  if (/^code$/i.test(m)) return "Portal figures";
  if (/^cache$/i.test(m)) return "Saved reading";
  const base = m.replace(/\s*\(key \d+\)\s*$/i, "").replace(/^(ai-\d+|rules-\d+):/i, "");
  if (!/^(claude|gemini)/i.test(base)) return m;
  return base.replace(/-(\d+)-(\d+)(?=-|$)/, " $1.$2").replace(/-/g, " ").replace(/\b([a-z])/g, (x) => x.toUpperCase());
}

/** Who answered, in one word: "Gemini" when a person chose it, else "Claude". */
export const modelLabel = (model) => (/gemini/i.test(model || "") ? "Gemini" : "Claude");
