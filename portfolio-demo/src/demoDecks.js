// Portfolio demo: the sample presentations of PMO Workspace > Presentations. This part is loaded before the portal, which reads
// the list once (rules/decks.mjs). The slides are drawn from the demo's own data in the moment a deck is opened (decks/).
import { ALL } from "../decks/index.js";
import { deckData } from "../decks/data.js";
import { CSS, play, ready, still } from "../decks/player.js";
import { makePdf } from "../decks/pdf.js";
import { esc, setWords } from "../decks/kit.js";
import { DAY } from "./demoStore.js";
import { loadBrand, SITE_WORDS, MANAGER_WORDS, OFFICE_WORDS } from "./demoBrand.js";
import { textRules } from "./demoWords.js";
import { notify } from "./demoNotify.js";
import { track } from "./demoAnalytics.js";

const FAMILIES = [["DM Serif Display", ["400"]], ["Inter", ["400", "500", "600"]], ["Space Grotesk", ["500"]], ["IBM Plex Mono", ["500"]]];
const deck = (id) => decks.find((d) => d.id === id) || decks[0];
let D = null, decks = ALL, pics = new Map(), pages = new Map(), faces = null, photos = null;

/** The figures of this moment. The page asks for them again each time it opens. */
function fresh() {
  const b = loadBrand(), low = (a) => a.map((s) => s.toLowerCase()), [s1, sN] = b.site === "campus" ? ["Site", "Sites"] : SITE_WORDS[b.site], [m1, mN] = low(MANAGER_WORDS[b.manager] || MANAGER_WORDS.pm);
  const rules = textRules({ ...b, currency: "PKR" }); if (b.site !== "campus" && b.site !== "site") rules.push([/\bsites\b/g, sN.toLowerCase()], [/\bSite\b/g, s1], [/\bsite\b/g, s1.toLowerCase()]);
  setWords(rules.length ? (s) => rules.reduce((x, [re, to]) => x.replace(re, to), s) : null);
  photos ||= Object.fromEntries(Object.entries(window.__FRONT__?.files("project-attachments/") || {}).filter(([k]) => /skills-lab.*\.(jpe?g|webp|png)$/i.test(k)));   // blob: addresses, start/early.js
  D = deckData(window.__DEMO__?.tables || {}, { brand: { ...window.__DEMO_BRAND__, name: b.name, logo: b.logo }, media: photos, today: DAY, words: { site: s1.toLowerCase(), sites: sN.toLowerCase(), Site: s1, Sites: sN, manager: m1, managers: mN, office: OFFICE_WORDS[b.office] || "PMO" } });
  pics = new Map(); for (const u of pages.values()) URL.revokeObjectURL(u); pages = new Map();
  // Only what can be told with the data of this moment: a deck without its project, a slide without its figures is not offered.
  decks = ALL.map((d) => ready(d, D)).filter((d) => d.slides.length > 3 && (!d.ok || d.ok(D))); offer(); return D;
}
/** The portal keeps this list and reads it again each time the page is drawn. */
const list = (window.__DEMO_DECKS__ = []);
function offer() { list.splice(0, list.length, ...[...decks].sort((a, b) => b.sort.localeCompare(a.sort)).map((d) => ({ id: d.id, title: d.title, sub: d.sub, date: d.date, sort: d.sort, slides: d.slides.length, cat: d.cat, pdf: true }))); }
function blobOf(uri) { const [head, b64] = uri.split(","), bin = atob(b64), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return URL.createObjectURL(new Blob([bytes], { type: head.slice(5, -7) })); }
/** The page's own font rules for the four typefaces of the slides, with the font inside each rule. */
function fontRules() {
  if (faces) return faces; const out = [];
  for (const s of document.styleSheets) { let r = []; try { r = s.cssRules; } catch { continue; } for (const x of r) { if (x.type !== 5) continue; const fam = x.style.getPropertyValue("font-family").replace(/["']/g, "").trim(), w = x.style.getPropertyValue("font-weight") || "400"; if (FAMILIES.some(([f, ws]) => f === fam && (ws.includes(w) || w.includes(" ")))) out.push(x.cssText); } }
  return (faces = out.join("\n"));
}

offer();
window.__DEMO_DECK__ = {
  fresh,
  /** Card picture n of a deck: a finished slide, drawn live. */
  still(id, n) { const k = id + n, d = deck(id); if (!D) fresh(); if (!pics.has(k)) pics.set(k, still(d, d.cards[n] ?? 0, D)); return pics.get(k); },
  /** The address of a deck for the viewer's frame. */
  url(id) {
    if (!D) fresh();
    if (!pages.has(id)) pages.set(id, URL.createObjectURL(new Blob([`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(deck(id).title)}</title><style>${fontRules()}\n${CSS}</style></head><body><script>parent.__DEMO_DECK__.start(window,${JSON.stringify(id)})</script></body></html>`], { type: "text/html" })));
    return pages.get(id);
  },
  start(win, id) { if (!D) fresh(); play(win, deck(id), D); },
  opened(id) { track("feature_used", { feature: "presentation_open", control: id }); },
  link: (id) => `${location.origin}${location.pathname}?deck=${id}`,
  async pdf(id) {
    const d = deck(id); fresh(); track("feature_used", { feature: "export", file_type: "pdf", control: "presentation" });
    try {
      const file = await makePdf(d, D, fontRules(), (i, n) => notify(`Making the PDF: slide ${i} of ${n}`, { ms: 4000 })), a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: `${d.title}.pdf` });
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); notify(`“${d.title}” is in your downloads.`);
    } catch { notify("The PDF could not be made in this browser."); }
  },
};
