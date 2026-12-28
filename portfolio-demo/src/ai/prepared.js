// Prepared versions for texts that stand in the demo's own data (tasks, notes, achievements): the first text a visitor tries
// the Enhance button on. Key = the text in small letters without punctuation. Everything else goes through the rules of writer.js.
const key = (s) => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const LIST = [];
export const PREPARED = Object.fromEntries(LIST.map(([text, versions]) => [key(text), versions]));
