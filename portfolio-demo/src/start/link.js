// A link that opens the demo in somebody's own name:  /?for=Acme+Health&look=aqua&currency=AED
//   for       the organisation's name            look      monsoon | aqua | prestige | imperial | light | dark (boot.js)
//   currency  USD | EUR | GBP | AED | SAR | PKR  main, accent   colours, six hex digits        mark      arch | shield | tower | leaf
//   site, manager, office                        the words the portal uses (demoWords.js)        terms     short = the first office's short forms (demoPlain.js)
// "Make it yours" writes such a link. It holds choices only: nothing is sent, the page reads them from its own address.
export const ORG_KEY = "cpp-demo-brand";         // localStorage: the choices of "Make it yours" (demoBrand.js)
const HEX = /^#?([0-9a-f]{6})$/i, WORD = /^[a-z]{2,12}$/;
const FIELDS = { for: ["name", (v) => v.replace(/\s+/g, " ").trim().slice(0, 48)], currency: ["currency", (v) => (/^(USD|EUR|GBP|AED|SAR|PKR)$/i.test(v) ? v.toUpperCase() : null)],
  main: ["primary", (v) => (HEX.test(v) ? "#" + HEX.exec(v)[1].toUpperCase() : null)], accent: ["accent", (v) => (HEX.test(v) ? "#" + HEX.exec(v)[1].toUpperCase() : null)],
  mark: ["logoStyle", (v) => (/^(arch|shield|tower|leaf)$/.test(v) ? v : null)],
  site: ["site", (v) => (WORD.test(v) ? v : null)], manager: ["manager", (v) => (WORD.test(v) ? v : null)], office: ["office", (v) => (WORD.test(v) ? v : null)],
  terms: ["terms", (v) => (/^(plain|short)$/.test(v) ? v : null)] };

/** Reads the address once and keeps what it says. True when the link was made for somebody by name. */
export function fromLink() {
  const q = new URLSearchParams(location.search), got = {};
  for (const [k, [field, read]] of Object.entries(FIELDS)) { const v = q.has(k) ? read(q.get(k)) : null; if (v) got[field] = v; }
  if (!Object.keys(got).length) return false;
  try { localStorage.setItem(ORG_KEY, JSON.stringify({ ...JSON.parse(localStorage.getItem(ORG_KEY) || "{}"), ...(got.name ? { logo: null } : {}), ...got })); } catch { /* a private window */ }
  return !!got.name;
}
/** The link for these choices (only what differs from the start values). look = the short name boot.js knows. */
export function linkFor(b, defaults, look, base) {
  const q = new URLSearchParams();
  for (const [k, [field]] of Object.entries(FIELDS)) if (b[field] && b[field] !== defaults[field]) q.set(k, k === "main" || k === "accent" ? b[field].slice(1).toLowerCase() : b[field]);
  if (look && look !== "dark") q.set("look", look);
  const s = q.toString();
  return base + (s ? `?${s}` : "");
}
