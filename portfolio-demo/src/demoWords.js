// Portfolio demo: money and words on screen. The fixed demo rates, short amounts (K / M / B), and the swap of the organisation's
// name, the currency code and the visitor's own words in the page's text as it renders ("Make it yours", demoBrand.js).
import { orgName } from "./demoBrand.js";

// Fixed demo rates: how many units of the data's base currency (PKR) make one unit of each currency.
export const CURRENCIES = { USD: { rate: 280, label: "US dollar" }, GBP: { rate: 355, label: "Pound sterling" }, AED: { rate: 76.25, label: "UAE dirham" },
  PKR: { rate: 1, label: "Pakistani rupee" } };
export const SITE_WORDS = { campus: ["Campus", "Campuses"], site: ["Site", "Sites"], region: ["Region", "Regions"], branch: ["Branch", "Branches"], plant: ["Plant", "Plants"] };
export const MANAGER_WORDS = { pm: ["Project Manager", "Project Managers"], lead: ["Project Lead", "Project Leads"], engineer: ["Engineer in Charge", "Engineers in Charge"] };
export const OFFICE_WORDS = { pmo: "PMO", office: "Projects Office", team: "Capital Projects Team" };

// ── money: K / M / B, used by the portal's formatters through build rules ──
export function compact(v, d = 1) {
  const n = Number(v) || 0, a = Math.abs(n), s = n < 0 ? "-" : "";
  const f = (x, dd) => x.toLocaleString("en", { minimumFractionDigits: dd, maximumFractionDigits: dd });
  if (a >= 1e9) return s + f(a / 1e9, d) + "B";
  if (a === 0) return "0";
  if (a >= 1e6) return s + f(a / 1e6, d) + "M";
  if (a >= 1e3) return s + f(a / 1e3, d) + "K";
  return s + Math.round(a).toLocaleString("en");
}

// ── the page's text: organisation name, currency code and the visitor's words ──
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function textRules(b) {
  const rules = [];
  const name = orgName(b);
  if (name !== "Your Organisation") rules.push([/Your Organisation/g, name]);
  if (b.currency !== "PKR") rules.push([/\bPKR\b/g, b.currency]);
  const [s1, sN] = SITE_WORDS[b.site] || SITE_WORDS.campus;
  if (b.site !== "campus") {
    rules.push([/Campus \/ Sites/g, sN], [/Campus\/Site/g, s1], [/campus \/ site/g, s1.toLowerCase()], [/Campuses \/ Sites/g, sN], [/campuses \/ sites/g, sN.toLowerCase()],
      [/\bCAMPUSES\b/g, sN.toUpperCase()], [/\bCAMPUS\b/g, s1.toUpperCase()], [/\bCampuses\b/g, sN], [/\bcampuses\b/g, sN.toLowerCase()],
      [/\bCampus\b/g, s1], [/\bcampus\b/g, s1.toLowerCase()]);
  }
  if (b.manager !== "pm") {
    const [m1, mN] = MANAGER_WORDS[b.manager];
    rules.push([/\bPROJECT MANAGERS\b/g, mN.toUpperCase()], [/\bPROJECT MANAGER\b/g, m1.toUpperCase()], [/\bProject Managers\b/g, mN], [/\bProject Manager\b/g, m1],
      [/\bProject managers\b/g, mN[0] + mN.slice(1).toLowerCase()], [/\bProject manager\b/g, m1[0] + m1.slice(1).toLowerCase()],
      [/\bproject managers\b/g, mN.toLowerCase()], [/\bproject manager\b/g, m1.toLowerCase()]);
  }
  if (b.office !== "pmo") rules.push([/\bPMO\b/g, OFFICE_WORDS[b.office]]);
  return rules;
}
const SKIP = "script,style,textarea,input,select,code,[contenteditable],.dm,.dm-entry,.dt-card,.mc,[data-customise],[data-demo-note]";
export function installText(b) {
  const rules = textRules(b);
  if (!rules.length) return () => {};
  const any = new RegExp(rules.map(([re]) => re.source).join("|"));
  const fix = (s) => { let out = s; for (const [re, to] of rules) out = out.replace(re, to); return out; };
  const doText = (n) => {
    const v = n.nodeValue;
    if (!v || !any.test(v) || n.parentElement?.closest(SKIP)) return;
    const w = fix(v);
    if (w !== v) n.nodeValue = w;
  };
  const doAttrs = (el) => {
    for (const a of ["placeholder", "title", "aria-label", "alt"]) {
      const v = el.getAttribute?.(a);
      if (v && any.test(v) && !el.closest(SKIP)) { const w = fix(v); if (w !== v) el.setAttribute(a, w); }
    }
  };
  const walk = (root) => {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    doAttrs(root);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) n.nodeType === 3 ? doText(n) : doAttrs(n);
  };
  // Handled inside the observer callback (a microtask, before the browser paints), so the original word
  // never flashes on screen; the second pass after our own change finds nothing to do.
  const mo = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "characterData") doText(m.target);
      else if (m.type === "attributes") doAttrs(m.target);
      else for (const n of m.addedNodes) if (n.isConnected) walk(n);
    }
  });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "title", "aria-label", "alt"] });
  walk(document.body);
  // The document title too.
  const t = document.querySelector("title");
  if (t) { const fixTitle = () => { const w = fix(document.title); if (w !== document.title) document.title = w; }; fixTitle(); new MutationObserver(fixTitle).observe(t, { childList: true }); }
  return () => mo.disconnect();
}
