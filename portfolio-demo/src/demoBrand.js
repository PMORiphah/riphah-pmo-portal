// Portfolio demo: "Make it yours". The visitor's organisation name, logo, colours, currency and words,
// saved in this browser. They are applied when the page starts (applyBrand, before the portal loads):
//   colours   → the portal's brand palette in the Original look (theme.js reads window.__DEMO_BRAND__.colors, build rule);
//               the four living looks keep their own colours;
//   logo      → drawn in the side menu by window.__dmMark (rules/shell.mjs): one of four marks with the organisation's name in
//               the look's own headline type, or the visitor's upload, shown so that it reads on every ground (demoLogo.js);
//   currency  → figures converted by the demo backend at fixed demo rates (demoMoney.js) and the
//               currency code swapped on screen; amounts shown in K / M / B (window.__dmM, build rules);
//   name and words → swapped in the page's text as it renders (demoWords.js).
import { CURRENCIES, compact } from "./demoWords.js";
import { ORG_KEY } from "./start/link.js";
import { LOOKS, readLook } from "./start/looks.js";
export { CURRENCIES, compact, installText, SITE_WORDS, MANAGER_WORDS, OFFICE_WORDS } from "./demoWords.js";

export const KEY = ORG_KEY;
export const DEFAULTS = Object.freeze({ name: "", logo: null, logoStyle: "arch", primary: "#2C7BC4", accent: "#E0A94A", currency: "USD",
  site: "site", manager: "pm", office: "pmo", terms: "plain" });

export const PRIMARIES = ["#2C7BC4", "#1F8A70", "#6A4FB6", "#C2410C", "#0E7490", "#334155"];
export const ACCENTS = ["#E0A94A", "#2BD4D4", "#F472B6", "#A3E635", "#FB923C"];

const safe = (f, d = null) => { try { return f(); } catch { return d; } };
export const loadBrand = () => ({ ...DEFAULTS, ...(safe(() => JSON.parse(localStorage.getItem(KEY) || "null")) || {}) });
export const saveBrand = (b) => safe(() => { localStorage.setItem(KEY, JSON.stringify(b)); return true; }, false);
export const isDefault = (b) => Object.keys(DEFAULTS).every((k) => (b[k] ?? null) === DEFAULTS[k]);
export const orgName = (b) => (b.name || "").trim() || "Your Organisation";

// ── colours ──
const hex = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); const n = m ? parseInt(m[1], 16) : 0x2c7bc4; return [n >> 16, (n >> 8) & 255, n & 255]; };
const toHex = (r, g, b) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase();
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(...x.map((v, i) => v + (y[i] - v) * t)); };
/** How light a colour is, 0..1, as the eye sees it (WCAG). */
export const light = (h) => { const c = hex(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
// A visitor may choose any colour. The main one carries white words, its bright version is drawn on navy: a very light main
// colour is deepened, a very dark one brightened, until both can be read. The accent carries dark words: a very dark one is brightened.
const until = (c, to, ok) => { for (let i = 0; i < 12 && !ok(light(c)); i++) c = mix(c, to, 0.12); return c; };
export function paletteOf(b) {
  return { blue: until(b.primary, "#000000", (l) => l <= 0.24), blueBright: until(mix(b.primary, "#FFFFFF", 0.22), "#FFFFFF", (l) => l >= 0.2), navy: mix(b.primary, "#0A1420", 0.62), navyDeep: mix(b.primary, "#050B14", 0.78),
    gold: until(b.accent, "#FFFFFF", (l) => l >= 0.25), goldDeep: mix(b.accent, "#000000", 0.18) };
}
/** The monthly report and the e-mails are the visitor's own documents: their colours in every look (rules/evening.mjs).
 *  null as long as nobody chose a colour. onGold = words on the accent; goldInk = the accent as words on white; lit = the accent on the main colour. */
export function paperOf(b) {
  if (b.primary === DEFAULTS.primary && b.accent === DEFAULTS.accent) return null;
  const own = b.primary !== DEFAULTS.primary, gold = until(b.accent, "#000000", (l) => l <= 0.5);
  return { navy: own ? until(mix(b.primary, "#0A1420", 0.4), "#000000", (l) => l <= 0.12) : "#185078", gold, onGold: light(gold) > 0.2 ? "#0D1929" : "#FFFFFF", goldInk: until(b.accent, "#000000", (l) => l <= 0.17),
    lit: until(mix(b.accent, "#FFFFFF", 0.3), "#FFFFFF", (l) => l >= 0.5), tint: mix(b.accent, "#FFFFFF", 0.91), panel: mix(b.primary, "#FFFFFF", 0.94) };
}

// ── the mark ──
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const EMBLEMS = {
  arch: (c1, c2) => `<path d="M14 54V30a18 18 0 0 1 36 0v24" fill="none" stroke="${c1}" stroke-width="4.5"/><path d="M8 56h48" stroke="${c1}" stroke-width="5" stroke-linecap="round"/><g fill="${c2}"><rect x="21" y="35" width="5.4" height="16" rx="1.4"/><rect x="29.3" y="29" width="5.4" height="22" rx="1.4"/><rect x="37.6" y="35" width="5.4" height="16" rx="1.4"/></g>`,
  shield: (c1, c2) => `<path d="M32 7 54 15.5V32c0 14-10 22.4-22 26.500C20 54.400 10 46 10 32V15.500Z" fill="none" stroke="${c1}" stroke-width="4.5" stroke-linejoin="round"/><path d="m22 33.500 8 8 14-17.500" fill="none" stroke="${c2}" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/>`,
  tower: (c1, c2) => `<path d="M12 56V27a3 3 0 0 1 3-3h13" fill="none" stroke="${c1}" stroke-width="4.5" stroke-linejoin="round"/><path d="M28 56V12a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v44M7 56h50" fill="none" stroke="${c1}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><g fill="${c2}"><rect x="35.500" y="17" width="9" height="5.500" rx="1.400"/><rect x="35.500" y="28" width="9" height="5.500" rx="1.400"/><rect x="35.500" y="39" width="9" height="5.500" rx="1.400"/><rect x="17.500" y="32" width="6" height="5.500" rx="1.400"/><rect x="17.500" y="43" width="6" height="5.500" rx="1.400"/></g>`,
  leaf: (c1, c2) => `<path d="M12 52C10 26 28 9 55 9c0 27-16 45-43 43Z" fill="none" stroke="${c1}" stroke-width="4.5" stroke-linejoin="round"/><path d="M9 56 40 24" stroke="${c2}" stroke-width="4.800" stroke-linecap="round"/><path d="M24 40V27M31 33h11" stroke="${c2}" stroke-width="3.600" stroke-linecap="round"/>`,
};
export const LOGO_STYLES = Object.keys(EMBLEMS);
export const LOGO_NAMES = { arch: "Arch", shield: "Shield", tower: "Towers", leaf: "Leaf" };
export const emblem = (style, c1, c2, attrs = "") => `<svg viewBox="0 0 64 64" aria-hidden="true" ${attrs}>${(EMBLEMS[style] || EMBLEMS.arch)(c1, c2)}</svg>`;

const FACE = { "original-dark": ["Inter", 640, "-.012em", 1], "original-light": ["Inter", 640, "-.012em", 1], signal: ["Geist", 620, "-.015em", 1.04], meridian: ["Schibsted Grotesk", 660, "-.015em", 1.04],
  nero: ["Bodoni Moda", 640, "-.01em", .95], hashiya: ["Markazi Text", 640, "0", 1.36] };
/** The organisation's mark for a ground: emblem and name, or the uploaded logo.
 *  o = { look, ink (the name), second (the emblem's second colour), dark (is the ground dark), h (height), w (most width), wide (room for a long name in full size) } */
export function markHtml(b, { look, ink, second, dark, h = 36, w = 196, small = false, wide = false }) {
  if (b.logo) {
    const how = b.logoHow?.[dark ? "dark" : "light"] || (dark ? "white" : "own"), H = Math.round(h * 1.16);
    const filter = how === "white" ? "brightness(0) invert(1)" : how === "ink" ? "brightness(0) opacity(.86)" : "none";
    const plate = how === "plate" ? `background:${dark ? "#FFFFFF" : "#10233A"};padding:${Math.round(h * .13)}px ${Math.round(h * .2)}px;border-radius:${Math.round(h * .2)}px;` : how === "tile" ? `border-radius:${Math.round(h * .2)}px;` : "";
    return `<img src="${esc(b.logo)}" alt="${esc(orgName(b))}" style="display:block;box-sizing:border-box;max-height:${H}px;max-width:${w}px;width:auto;height:auto;object-fit:contain;${plate}filter:${filter}">`;
  }
  const [face, weight, space, k] = FACE[look] || FACE["original-dark"], name = orgName(b), long = wide ? 1 : name.length > 30 ? .8 : name.length > 19 ? .88 : 1;
  const size = (h * .43 * k * long).toFixed(1);
  return `<span style="display:flex;align-items:center;gap:${Math.round(h * .3)}px;max-width:${w}px">${emblem(b.logoStyle, ink, second, `width="${h}" height="${h}" style="flex:none;display:block"`)}` +
    (small ? "" : `<span style="min-width:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere;text-wrap:balance;font:${weight} ${size}px/1.16 '${face}',Inter,sans-serif;letter-spacing:${space};color:${ink}">${esc(name)}</span>`) + `</span>`;
}

const svgUri = (svg) => "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
/** The same as one picture, where the portal asks for an image (its print pages, the install prompt). */
export function wordmark(b, { dark = false } = {}) {
  const pal = paletteOf(b), c1 = dark ? "#FFFFFF" : pal.navy, c2 = dark ? pal.gold : pal.blue;
  const name = orgName(b), fit = 270, size = Math.max(14, Math.min(34, Math.floor(fit / (name.length * 0.56))));
  const squeeze = name.length * size * 0.56 > fit ? ` textLength="${fit}" lengthAdjust="spacingAndGlyphs"` : "";
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 112" width="384" height="112"><g transform="translate(6 18) scale(1.15)">${(EMBLEMS[b.logoStyle] || EMBLEMS.arch)(c1, c2)}</g>` +
    `<text x="96" y="66" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="${size}" font-weight="650" fill="${c1}"${squeeze}>${esc(name)}</text></svg>`);
}
export function crest(b) {
  const pal = paletteOf(b);
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="192" height="192"><rect width="96" height="96" rx="22" fill="${pal.navy}"/><g transform="translate(16 15)">${(EMBLEMS[b.logoStyle] || EMBLEMS.arch)("#ffffff", pal.gold)}</g></svg>`);
}

/** Before the portal loads: colours, logo, money helper; returns the active settings. */
export function applyBrand() {
  const b = loadBrand(), theme = LOOKS[readLook()].theme;
  window.__dmM = compact;
  // The colours belong to the Original; the living looks have their own (they recolour the brand palette after this).
  window.__DEMO_BRAND__ = { ...b, colors: theme ? null : paletteOf(b), paper: paperOf(b), org: orgName(b), logo: b.logo || wordmark(b), crest: crest(b), rate: (CURRENCIES[b.currency] || CURRENCIES[DEFAULTS.currency]).rate };
  // The portal draws its brand block with this (rules/shell.mjs). T = the colours of the look in use.
  window.__dmMark = (T, kind) => {
    if (kind === "cover") return markHtml(b, { look: "original-dark", ink: "#FFFFFF", second: paperOf(b)?.lit || "#F3C877", dark: true, h: 58, w: 168, small: true });   // the monthly report's cover, always dark
    const look = document.documentElement.dataset.look || readLook(), ink = kind === "bar" ? T.text : T.sidebarName, dark = light(ink) > .5;
    const o = { look, ink, second: kind === "ghost" ? ink : dark ? T.gold || b.accent : T.blue || b.primary, dark };
    if (kind === "mini") return b.logo && b.logoRatio < 1.5 ? markHtml(b, { ...o, h: 32, w: 40 }) : emblem(b.logoStyle, ink, o.second, `width="34" height="34" style="display:block"`);
    if (kind === "ghost") return emblem(b.logoStyle, "#fff", "#fff", `width="100%" style="display:block"`);
    if (kind === "tiny") return markHtml(b, { ...o, h: 20, w: 62, small: !b.logo });
    if (kind === "bar") return markHtml(b, { ...o, h: 28, w: innerWidth < 380 ? 48 : 62, small: true });       // a phone's top bar: the name stands beside it
    if (kind === "sheet") return markHtml(b, { ...o, h: 36, w: Math.min(330, innerWidth - 40), wide: true });
    return markHtml(b, { ...o, h: kind === "short" ? 32 : 36, w: 186 });
  };
  return b;
}
