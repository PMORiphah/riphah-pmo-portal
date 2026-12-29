// Portfolio demo: money and words on screen ("Make it yours", demoBrand.js).
//   Money: the demo's own round rates, short amounts (K / M / B), and the small helpers the build rules (rules/money.mjs) put in
//          the places where the portal divides by a million itself.
//   Words: the organisation's name, the currency and the visitor's words for a site, a manager and the office, swapped in the text
//          of the page as it renders, and in what leaves it: pictures drawn on a canvas, spreadsheets, copied text, dialogs.
//          What a visitor typed themselves is never touched (demoNames.js).
import { orgName } from "./demoBrand.js";
import { SWAP, ownPattern, noteName } from "./demoNames.js";
import { SHORT, plain } from "./demoPlain.js";

// ── money ──
// How many units of the data's base currency (PKR) make one unit of each currency. Every amount in the demo is invented, so these are
// round demo rates, not exchange rates: the figures stay clean in every currency, and with amounts kept in steps of 500 (500 can be
// divided by each of them) nothing is ever rounded, so a total always equals the sum of its rows (tests/totals.mjs proves it).
export const CURRENCIES = {
  USD: { rate: 100, label: "US dollar", one: "dollar", many: "dollars" },
  EUR: { rate: 100, label: "Euro", one: "euro", many: "euros" },
  GBP: { rate: 125, label: "Pound sterling", one: "pound", many: "pounds" },
  AED: { rate: 25, label: "UAE dirham", one: "dirham", many: "dirhams" },
  SAR: { rate: 25, label: "Saudi riyal", one: "riyal", many: "riyals" },
  PKR: { rate: 1, label: "Pakistani rupee", one: "rupee", many: "rupees" },
};
/** The currency behind a rate: two of them share one (USD and EUR), so the visitor's own is asked first. */
export const codeOfRate = (rate) => { const c = globalThis.__DEMO_BRAND__?.currency; return CURRENCIES[c]?.rate === rate ? c : Object.keys(CURRENCIES).find((k) => CURRENCIES[k].rate === rate) || "USD"; };
const code = () => { const c = globalThis.__DEMO_BRAND__?.currency; return CURRENCIES[c] ? c : "PKR"; };
export const rateNow = () => CURRENCIES[code()].rate;
const round = (x, most) => x.toLocaleString("en", { maximumFractionDigits: most });

/** An amount, short: three figures that count, no idle zeros. 4,474,700 → "4.47M", 52,400,000 → "52.4M", 925,000 → "925K".
 *  From 100 million up it keeps d decimals ("447.5M"), so big totals stay as exact as the portal shows them. */
export function compact(v, d = 1) {
  const n = Number(v) || 0, a = Math.abs(n), s = n < 0 ? "-" : "";
  if (a === 0) return "0";
  const places = (x, big) => (x < 10 ? 2 : x < 100 ? Math.max(1, big) : big);
  if (a >= 999.95e6) return s + round(a / 1e9, places(a / 1e9, d)) + "B";
  if (a >= 999.5e3) return s + round(a / 1e6, places(a / 1e6, d)) + "M";
  if (a >= 999.5) return s + round(a / 1e3, places(a / 1e3, Math.max(0, d - 1))) + "K";
  return s + (a < 100 && a % 1 ? a.toFixed(2) : round(a, 0));
}
/** What was typed or shown short, as a number: "4.47M", "USD 925K", "12,500", "3 million". Nothing readable: 0. */
export function readShort(t) {
  const m = /(-?\d[\d,]*(?:\.\d+)?|-?\.\d+)\s*(billion|million|thousand|bn|b|mn|m|k)?(?![a-z])/i.exec(String(t ?? ""));
  if (!m) return 0;
  const u = (m[2] || "")[0]?.toLowerCase();
  return parseFloat(m[1].replace(/,/g, "")) * (u === "b" ? 1e9 : u === "m" ? 1e6 : u === "k" || u === "t" ? 1e3 : 1);
}
/** What a visitor typed into an amount box: "50,000", "$50,000", "50K", "USD 1.2 million". Nothing: null. Not one amount: NaN. */
export function readTyped(t) {
  const s = String(t ?? "").replace(/pkr|usd|eur(?:os?)?|gbp|aed|sar|us\$|dhs?\.?|rs\.?|[₨$£€﷼,\s]/gi, "");
  if (!s) return null;
  const m = /^(-?(?:\d+\.?\d*|\.\d+))(billion|million|thousand|bn|b|mn|m|k)?\.?$/i.exec(s);
  return m ? Math.round(readShort(m[0]) * 100) / 100 : NaN;
}
// Bare figures need a unit in the caption beside them: millions in the base currency, thousands in the others (an average project is
// about 90 thousand dollars: in millions every figure would read 0.1).
const unit = () => (code() === "PKR" ? { by: 1e6, word: "million", short: "M" } : { by: 1e3, word: "thousand", short: "K" });
// The living budget pictures work in millions of the base currency; these write their labels in the visitor's.
const HELPERS = {
  __dmM: compact,
  __dmB: (m, d) => compact((Number(m) || 0) * 1e6 / rateNow(), d),
  __dmV: (m) => { const x = (Number(m) || 0) * 1e6 / rateNow() / unit().by; return code() === "PKR" ? x.toFixed(1) : round(x, x < 10 ? 1 : 0); },
  __dmTick: (m) => round((Number(m) || 0) / rateNow(), 2),
  __dmCode: code,
  __dmRate: rateNow,
  // what stands under "Active projects": together the parts are the figure above them
  __dmLim: (which) => globalThis.__DM_LIMITS?.[which] ?? 0.95,          // the limits of Settings (data/views.mjs keeps them)
  __dmActive: (all, onTime, late, undated = 0, unknown = 0) => { if (unknown || (undated && undated !== all && __dmLim("own") === true)) { const run = (onTime || 0) + (late || 0) + unknown + undated, idle = Math.max(0, all - run); return [`${run} under way`, idle && `${idle} not started`, undated && `${undated} without planned dates`].filter(Boolean).join(" · "); } const going = (onTime || 0) + (late || 0), rest = Math.max(0, (all || 0) - going - undated); if (undated) return undated === all ? "None has planned dates" : [going && `${going} under way`, rest && `${rest} not started`, `${undated} without planned dates`].filter(Boolean).join(" · "); return !all ? "Nothing under way yet" : !rest ? "All under way" : `${going} under way · ${rest} not started`; },
  __dmUnit: unit,
  __dmSteps: () => [1e8, 5e7, 2e7, 1e7, 5e6, 2e6, 1e6, 5e5, 2e5, 1e5, 5e4, 2e4, 1e4].map((v) => v * rateNow() / 1e6),      // round amounts for a scale
  // days of the calendar between a moment and now, in the portal's own time zone: a picture of the day before yesterday is not from "yesterday"
  __dmDays: (iso) => { const day = (t) => Math.floor((t + 5 * 36e5) / 864e5); return Math.max(0, day(Date.now()) - day(Date.parse(iso))); },
  __dmRead: readShort,
  __dmTyped: readTyped,
  __dmCoin: (many) => CURRENCIES[code()][many ? "many" : "one"],
  __dmAdmin: () => ((globalThis.__DEMO_BRAND__?.office || "pmo") === "pmo" ? "PMO" : "Admin"),       // the role under a person's name
  __dmTerm: (short, word) => (globalThis.__DEMO_BRAND__?.terms === "short" ? short : word),      // demoPlain.js, rules/words.mjs
  // Replaced by installText below when there is something to swap.
  __dmSay: (s) => s, __dmHtml: (s) => s, __dmBook: (wb) => wb, __dmFile: (s) => s,
};
if (typeof window !== "undefined") Object.assign(window, HELPERS);

// ── words ──
export const SITE_WORDS = { campus: ["Campus", "Campuses"], site: ["Site", "Sites"], region: ["Region", "Regions"], branch: ["Branch", "Branches"], plant: ["Plant", "Plants"] };
export const MANAGER_WORDS = { pm: ["Project Manager", "Project Managers"], lead: ["Project Lead", "Project Leads"], engineer: ["Engineer in Charge", "Engineers in Charge"] };
export const OFFICE_WORDS = { pmo: "PMO", office: "Projects Office", team: "Capital Projects Team" };
// Three letters have to make room for a name: in a label, a title or a chip it is shorter, in a round badge its initials.
const OFFICE_SHORT = { office: "Projects Office", team: "Projects Team" }, OFFICE_BADGE = { office: "PO", team: "CPT" };
const SHORT_MANAGER = { lead: ["Lead", "Leads"], engineer: ["Engineer", "Engineers"] };       // where the portal says only "manager" or "PM"

const up = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// The new word, written the way the old one was: CAMPUS, Campus, campus; Project Manager, Project manager, project manager.
const like = (found, title) => {
  if (/[A-Z]{2}/.test(found) && found === found.toUpperCase()) return title.toUpperCase();
  const w = found.trim().split(/\s+/), big = /^[A-Z]/;
  if (!big.test(w[0])) return title.toLowerCase();
  return w.length > 1 && big.test(w[w.length - 1]) ? title : up(title.toLowerCase());
};
// "a project manager" → "an engineer in charge", "a PKR 5M order" → "an AED 200K order" (and "a USD …": it is said "you").
const withArticle = (a, gap, word) => (a ? (/^(?!eur)[aeio]/i.test(word) ? a[0] + "n" : a[0]) + gap : "") + word;
const ART = String.raw`(?:\b([Aa]n?)(\s+))?`;
// Job titles stay job titles: "Procurement Manager", "site manager", "Manager PMO".
const TITLES = /^(?:site|facilit(?:y|ies)|stores?|finance|procurement|line|shift|general|deputy|assistant|senior|warehouse|property|account|bank|plant|contracts?|commercial|branch|regional|area|it|hr|operations|product|quality|safety|construction|works|estates?|security|catering|hostel)\s+$/i;
const LEADS_IN = /^(?:the|no|by|all|each|every|per|any|your|new|our|one|its|their|this|that|a|an|and|or|to|for|from|of|with|ask|email|remind|assign|change)\s+$/i;

/** The swaps for one set of choices: [pattern, replacement], in order. */
export function textRules(b) {
  const rules = [];
  if (b.currency !== "PKR" && CURRENCIES[b.currency]) {
    const c = CURRENCIES[b.currency];
    rules.push([new RegExp(ART + String.raw`\bPKR\b`, "g"), (m, a, gap) => withArticle(a, gap, b.currency)],
      [/\brupees?\b/gi, (m) => like(m, /s$/i.test(m) ? c.many : c.one)], [/\bRs\.?(?=\s?\d)/g, b.currency]);
  }
  if (b.site !== "campus" && SITE_WORDS[b.site]) {
    const [one, many] = SITE_WORDS[b.site];
    // The portal often says both ("Campus / Sites", "campus or site"): one word is enough.
    rules.push([/\bcampus(es)?(?:\s*\/\s*|\s+or\s+)site(s)?\b/gi, (m, p1, p2) => like(m.split(/[\s/]/)[0], p1 || p2 ? many : one)],
      [/\bCampuses (?:&|and) hospitals\b/g, many],
      // Works on "the campus network": the word adds nothing, whatever a place is called.
      [/\bCampus (?=(?:Network|Firewall)\b)/g, ""],
      // On a campus, on a site; in a region; at a branch.
      ...(b.site === "site" ? [] : [[/\bon (its|their|each|every|this|that|the|a|one|any|all) campus(es)?\b/gi, (m, w, pl) => `${like(m.split(" ")[0], b.site === "region" ? "In" : "At")} ${w} ${(pl ? many : one).toLowerCase()}`]]),
      ...(b.site === "region" ? [] : [[/\bin (this|that|the|each|every|one|a|any) campus\b/gi, (m, w) => `${m[0] === "I" ? "At" : "at"} ${w} ${one.toLowerCase()}`]]),
      [new RegExp(ART + String.raw`\bcampus(es)?\b`, "gi"), (m, a, gap, pl) => withArticle(a, gap, like(a ? m.slice(a.length + gap.length) : m, pl ? many : one))]);
    // … and plain "site" where it means the same; not a visit to one, photos of one, or work on one.
    if (b.site !== "site") rules.push([/(\bon[ -]|\bbuilding |\bweb)?\b(sites?)\b(?!\.[a-z]{3,4}\b)(?!(?: |-)(?:visits?|photos?|work|works|survey|office|plan|manager|engineer|team|meeting|inspection|possession|preparation|clearance|handover)\b| in your browser|\. Allow)/gi,
      (m, before, w) => (before ? m : like(w, /s$/i.test(w) ? many : one))]);
  }
  if (b.manager !== "pm" && MANAGER_WORDS[b.manager]) {
    const [one, many] = MANAGER_WORDS[b.manager], [s1, sN] = SHORT_MANAGER[b.manager];
    rules.push([new RegExp(ART + String.raw`\b(project manager(s)?)\b`, "gi"), (m, a, gap, w, pl) => withArticle(a, gap, like(w, pl ? many : one))],
      [/(\b[A-Za-z’']+\s+)?\b(manager(s)?)\b(?! (?:PMO|Projects)\b|, (?:Projects Office|Capital Projects Team)\b)/gi, (m, before, w, pl) => {
        const title = before && (TITLES.test(before) || (/^[A-Z]/.test(before) && /^[A-Z]/.test(w) && !LEADS_IN.test(before)));
        if (title) return m;
        const word = like(w, pl ? sN : s1), a = /^(an?)(\s+)$/i.exec(before || "");
        return a ? withArticle(a[1], a[2], word) : (before || "") + word;
      }],
      // "PM" for short, never the afternoon: 3 PM.
      [new RegExp(String.raw`(\d\s?)?${ART}\bPM(s)?\b`, "g"), (m, digit, a, gap, pl, at, all) => (digit ? m : withArticle(a, gap, like(a || /[A-Za-z0-9’'")]\s*$/.test(all.slice(0, at)) ? "p" : "P", pl ? sN : s1)))]);
  }
  if (b.office !== "pmo" && OFFICE_WORDS[b.office]) {
    const o = OFFICE_WORDS[b.office], team = /team$/i.test(o);
    // A sentence takes the whole name; a label, a title or a chip the short one. (at, all: where in which text.)
    const fit = (all) => (all.length <= 36 && !/\bthe PMO\b|[.!?]\s*$/i.test(all) ? OFFICE_SHORT[b.office] : o);
    rules.push([/\bProject Management Office(?:\s*\(PMO\))?/gi, o],
      // Pages, lists and people that carry the three letters in their name do without them.
      [/\bPMO (?=(?:Achievements|Workspace|Goals|Presentations?|CAPEX Dashboard|Reviewer)\b)/g, ""], [/\bPMO Review\b/g, "Proposal Review"], [/\bPMO To-Do\b/g, "Team To-Do"],
      [/\bPMO [Pp]ortal\b/g, "Projects Portal"], [/\bPMO assistant\b/g, "portal assistant"], [/\bPMO Lead\b/g, "Lead"], [/\bpmo\.admin\b/g, "portal.admin"], [/\bpmo(?=[@.][a-z]+\.(?:example|org)\b)/g, "projects"], [/^pmo$/, "admin"], [/^(\W*·\s*)PMO Admin$/, "$1Admin"], [/\bPMO Admin\b/g, "Portal Admin"], [/\bWaiting on (?:the )?PMO\b/g, "With the office"], [/\b[Ww]hole PMO team\b/g, "The whole team"],
      [/\b(\d+) PMO(?=,)/g, (m, n) => `${n} admin${n === "1" ? "" : "s"}`], [/\bPMO (?=accounts?\b)/g, "admin "], [/\bin the PMO queue\b/g, "in the queue"], [/\band PMO (?=presentations\b)/g, "and "],
      [/\b(Head|Manager) PMO and (Head|Manager) PMO\b/g, (m, x, y) => `${x} and ${y.toLowerCase()} of the ${o}`], [/\bthe Head PMO\b/g, `the head of the ${o}`], [/\bExecutive PMO\b/g, "Projects Executive"],
      [/^(Head|(?:Deputy )?Manager|Trainee) PMO$/i, (m, x) => (/^h/i.test(x) ? `${x} of Projects` : /^t/i.test(x) ? "Projects Trainee" : `${x}, Projects`)],
      [/\b((?:Deputy |Assistant )?(?:Head|Manager|Director|Executive|Trainee)) PMO\b/g, (m, t, at, all) => `${t}, ${fit(all)}`],
      [new RegExp(ART + String.raw`\bPMO\b(?!\/)( team\b)?`, "gi"), (m, a, gap, t, at, all) => (/PMO/.test(m) ? withArticle(a, gap, fit(all)) + (t && !team ? t : "") : m)]);
  }
  // A finger cannot hover, and it taps ("hover text" is a thing, not something to do).
  if (globalThis.matchMedia?.("(hover: none)").matches) rules.push([/\bhover to read, click to open\b/gi, "tap to open"],
    [/\b(?:click|hover)(ing|ed|s)?\b(?! texts?\b)/gi, (m, end) => like(m, "Tap" + (!end ? "" : end === "s" ? end : "p" + end))]);
  // Last, so that nothing above can touch the name itself.
  const name = orgName(b);
  if (name !== "Your Organisation") rules.push([/Your Organisation/g, () => name], [/\b([Tt])he organisation['’]s capital programme\b/g, (m, t) => `${t}he capital programme of ${name}`]);
  // The sample's addresses end in the name too ("nadia@acme.example"): .example is a domain nobody can own.
  const mail = name === "Your Organisation" ? "" : name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).reduce((s, w) => ((s + w).length > 11 && s ? s : s + w), "").slice(0, 11);
  rules.push([/\bUniversity Google accounts\b/g, () => `Google accounts of ${name === "Your Organisation" ? "your organisation" : name}`], [/\buniversity\.example\b/g, (mail || "organisation") + ".example"]);
  return rules;
}

const MID = "\u2060";
/** One function that swaps everything in a text (mid: it goes on from a text before it), or null when there is nothing to swap. */
export function makeSwap(b) {
  const rules = textRules(b), short = b.terms === "short";
  if (!rules.length && short) return null;
  noteName(orgName(b));
  const any = new RegExp([...(short ? [] : [SHORT.source]), ...rules.map(([re]) => re.source)].join("|"), "i");
  // MID goes before a text that stands inside a sentence, so that no new word takes a capital there.
  const swap = (s, mid) => { let out = mid ? MID + s : s; if (!short && SHORT.test(s)) out = plain(out); for (const [re, to] of rules) out = out.replace(re, to); return mid ? out.slice(1) : out; };
  return (s, mid) => {
    if (typeof s !== "string" || !s || !any.test(s)) return s;
    // A plain amount needs no look at the visitor's own names.
    const own = SWAP.test(s.replace(/\bPKR\s?(?=[\d.,])/g, "")) ? ownPattern() : null;
    if (!own || !own.test(s)) return swap(s, mid);
    return s.split(own).map((part, i) => (i % 2 || !part ? part : swap(part, mid || i > 0))).join("");
  };
}

// ── the page ──
const OURS = ".dm,.dm-entry,.dt-card,.mc,[data-customise],[data-demo-note]";       // the demo's own panels speak for themselves
const SKIP = "script,style,textarea,input,select,code,[contenteditable]," + OURS;
const ATTRS = ["placeholder", "title", "aria-label", "aria-description", "aria-valuetext", "aria-roledescription", "alt", "label"];
// The text of a choice in a browser's own list may change only when the choice carries its value beside it.
const mayChange = (el) => !el || !el.closest(SKIP) || (el.tagName === "OPTION" && el.hasAttribute("value") && !el.closest(OURS));

// React writes "3 PDDs waiting" as three texts side by side: does this one go on from the one before it?
const ENDS = /[.!?·:→|•–—>“"(\n]\s*$/, INLINE = /^(?:B|STRONG|EM|I|A|U|MARK)$/;
function goesOn(n) {
  let p = n.previousSibling;
  if (!p && INLINE.test(n.parentElement?.tagName || "")) p = n.parentElement.previousSibling;
  while (p && !p.textContent.trim()) p = p.previousSibling;
  if (!p || (p.nodeType !== 3 && !INLINE.test(p.tagName) && !/^\s*[\d.,]+\s*%?\s*$/.test(p.textContent))) return false;
  return !ENDS.test(p.textContent);
}

/** A round badge or a mark in a chart: room for two or three letters. */
function isBadge(el) {
  if (el?.namespaceURI === "http://www.w3.org/2000/svg") return true;
  for (let e = el, i = 0; e && i < 2; e = e.parentElement, i++) { const r = e.getBoundingClientRect(); if (r.width > 0 && r.width <= 64 && Math.abs(r.width - r.height) < 6) return true; }
  return false;
}

export function installText(b) {
  const fix = makeSwap(b), badge = OFFICE_BADGE[b.office];
  if (!fix) return () => {};
  const doText = (n) => {
    const v = n.nodeValue;
    if (!v) return;
    const w = badge && v.trim() === "PMO" && isBadge(n.parentElement) ? badge : fix(v, goesOn(n));
    if (w !== v && mayChange(n.parentElement)) n.nodeValue = w;
  };
  const doAttrs = (el) => {
    for (const a of ATTRS) {
      const v = el.getAttribute?.(a);
      if (!v) continue;
      const w = fix(v);
      if (w !== v && !el.closest(OURS)) el.setAttribute(a, w);
    }
  };
  const walk = (root) => {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    doAttrs(root);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) n.nodeType === 3 ? doText(n) : doAttrs(n);
  };
  // Handled inside the observer's callback (before the browser paints), so the first word never flashes on screen; the second look
  // after our own change finds nothing left to do.
  const mo = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "characterData") doText(m.target);
      else if (m.type === "attributes") doAttrs(m.target);
      else for (const n of m.addedNodes) if (n.isConnected) walk(n);
    }
  });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  walk(document.body);
  const t = document.querySelector("title");
  if (t) { const fixTitle = () => { const w = fix(document.title); if (w !== document.title) document.title = w; }; fixTitle(); new MutationObserver(fixTitle).observe(t, { childList: true }); }
  outside(fix);
  return () => mo.disconnect();
}

// ── what leaves the page, or never becomes text in it ──
function outside(fix) {
  // Names of files: words joined by "_".
  const file = (s) => fix(String(s).replace(/_/g, " ")).replace(/ /g, "_");
  Object.assign(window, { __dmSay: fix, __dmHtml: (s) => swapHtml(s, fix), __dmFile: (s) => (/_/.test(s) ? file(s) : fix(s)), __dmBook: (wb) => swapBook(wb, fix) });
  // Words painted on a canvas (the budget pictures, the presentations' charts); some are painted again in every frame, so what was
  // swapped once is remembered.
  const known = new Map(), paint = (s) => {
    if (typeof s !== "string") return s;
    let w = known.get(s);
    if (w === undefined) { if (known.size > 3000) known.clear(); known.set(s, w = fix(s)); }
    return w;
  };
  for (const C of [globalThis.CanvasRenderingContext2D, globalThis.OffscreenCanvasRenderingContext2D]) {
    if (!C) continue;
    for (const f of ["fillText", "strokeText", "measureText"]) {
      const real = C.prototype[f];
      if (typeof real === "function") C.prototype[f] = function (s, ...rest) { return real.call(this, paint(s), ...rest); };
    }
  }
  // Copied text and the browser's own questions.
  const clip = navigator.clipboard;
  if (clip?.writeText) { const real = clip.writeText.bind(clip); try { clip.writeText = (s) => real(fix(s)); } catch { /* a browser that does not allow it copies the portal's own words */ } }
  for (const f of ["confirm", "alert", "prompt"]) { const real = window[f]?.bind(window); if (real) window[f] = (s, ...rest) => real(fix(s), ...rest); }
}

/** A page of its own (the previews of the e-mails sit in frames, which the look-out above does not see into): only the text between the tags. */
function swapHtml(html, fix) {
  let code = false;
  return String(html).split(/(<[^>]*>)/).map((part, i) => {
    if (i % 2 === 0) return code ? part : fix(part);
    if (/^<\/?(?:style|script)\b/i.test(part)) code = part[1] !== "/";
    return part.replace(/\b(alt|title)="([^"]*)"/g, (m, a, v) => `${a}="${fix(v)}"`);
  }).join("");
}

/** A finished workbook (SheetJS or ExcelJS) in the visitor's words: cells, number formats and sheet names. */
function swapBook(wb, fix) {
  try {
    if (Array.isArray(wb?.SheetNames)) {
      wb.SheetNames.forEach((name, i) => {
        const ws = wb.Sheets[name];
        for (const [ref, c] of Object.entries(ws || {})) {
          if (ref[0] === "!" || !c || typeof c !== "object") continue;
          if (typeof c.v === "string") { c.v = fix(c.v); delete c.w; delete c.h; delete c.r; }
          if (typeof c.z === "string") c.z = fix(c.z);
        }
        const to = fix(name).slice(0, 31);
        if (to !== name && !wb.Sheets[to]) { wb.Sheets[to] = ws; delete wb.Sheets[name]; wb.SheetNames[i] = to; }
      });
      return wb;
    }
    for (const ws of wb?.worksheets || []) {
      ws.eachRow({ includeEmpty: false }, (row) => row.eachCell({ includeEmpty: false }, (c) => {
        const v = c.value;
        if (typeof v === "string") { const w = fix(v); if (w !== v) c.value = w; }
        else if (v && Array.isArray(v.richText)) c.value = { ...v, richText: v.richText.map((r) => ({ ...r, text: fix(r.text) })) };
        else if (v && typeof v.text === "string") c.value = { ...v, text: fix(v.text) };
        if (typeof c.numFmt === "string") { const w = fix(c.numFmt); if (w !== c.numFmt) c.numFmt = w; }
        const list = c.dataValidation;
        if (list?.formulae?.length && typeof list.formulae[0] === "string") c.dataValidation = { ...list, formulae: list.formulae.map((x) => (typeof x === "string" ? fix(x) : x)), prompt: fix(list.prompt), error: fix(list.error) };
      }));
      const to = fix(ws.name).slice(0, 31);
      if (to !== ws.name && !(wb.worksheets || []).some((x) => x !== ws && x.name === to)) ws.name = to;
      const hf = ws.headerFooter;
      if (hf) for (const k of Object.keys(hf)) if (typeof hf[k] === "string") hf[k] = fix(hf[k]);
    }
    if (typeof wb.title === "string") wb.title = fix(wb.title);
  } catch (e) { console.warn("words in the workbook", e); }
  return wb;
}
