// The six looks as the demo's own screens see them: the start screen, the demo bar, the "Make it yours" panel.
// Colours are the portal's own (src/theme.js and src/themes/v2/*), so nothing around the portal ever looks foreign.
//   theme / mode   what is stored on this device: "pmo-theme" (none = the Original) and "pmo-mode"
//   v              CSS variables; every text colour keeps 4.5:1 on its ground, muted text included
//   river          the start screen's light: `in` = what comes in (requests), `out` = the budget steps it leaves in:
//                  0 requested, 1 recommended, 2 approved, 3 released, 4 paid
//   face           the look's own headline type (file = where the page keeps it); size = correction, so that every face
//                  fills the same width
export const LOOKS = {
  "original-dark": {
    theme: null, mode: "dark", name: "Original", tag: "Dark", blurb: "Navy glass and gold.",
    v: { bg: "#070E1B", bg2: "#10294A", ink: "#F4F7FC", soft: "#CBD6E6", muted: "#98AAC3", line: "rgba(148,178,220,.18)", card: "#0E1A2E", card2: "#14253F", accent: "#E7B355", on: "#1A1203", link: "#8CC1F2", side: "#0D2440", glow: "rgba(224,169,74,.34)" },
    river: { in: ["#E0A94A", "#FFD998", "#B8772A"], out: ["#E0A94A", "#4A9BE0", "#22C4A8", "#3CC8F5", "#9A8CEB"] },
    face: { family: "Front Display", weight: 560, space: "-.022em", size: 1 },
  },
  "original-light": {
    theme: null, mode: "light", name: "Original", tag: "Light", blurb: "The same, by daylight.",
    v: { bg: "#EEF2F7", bg2: "#FFFFFF", ink: "#0F2338", soft: "#34485E", muted: "#516579", line: "rgba(18,46,82,.15)", card: "#FFFFFF", card2: "#F6F9FD", accent: "#14395C", on: "#FFFFFF", link: "#1A5F99", side: "#F7FAFD", glow: "rgba(224,169,74,.42)" },
    river: { in: ["#DE9E31", "#F2BE5C", "#B97A1E"], out: ["#D99A34", "#2F7BC4", "#12A38B", "#1AA6D6", "#7262CC"] },
    face: { family: "Front Display", weight: 560, space: "-.022em", size: 1 },
  },
  signal: {
    theme: "signal", mode: "dark", name: "Monsoon", tag: "", blurb: "Night rain, warm lamps.",
    v: { bg: "#060F28", bg2: "#12264F", ink: "#F6F9FF", soft: "#D8E2F5", muted: "#A9B9DA", line: "rgba(150,196,255,.20)", card: "#0F1D3D", card2: "#15274F", accent: "#7ED8F2", on: "#041219", link: "#B4ECFB", side: "#081433", glow: "rgba(126,216,242,.32)" },
    river: { in: ["#FFC259", "#FFE3A6", "#E08A2C"], out: ["#FFCB6B", "#6DB3FF", "#45E39A", "#4FE6EE", "#B896FF"] },
    face: { family: "Geist", file: "themes/fonts/v2/signal-geist.woff2", weight: 640, space: "-.032em", size: .93 },
  },
  meridian: {
    theme: "meridian", mode: "light", name: "Aqua", tag: "", blurb: "Sun through clear water.",
    v: { bg: "#EAF6F8", bg2: "#FFFFFF", ink: "#0C2230", soft: "#263F4E", muted: "#3E5664", line: "rgba(12,74,87,.17)", card: "#FFFFFF", card2: "#F2FAFB", accent: "#0A5E9E", on: "#FFFFFF", link: "#0A5E9E", side: "#08303E", glow: "rgba(14,133,151,.30)" },
    river: { in: ["#EDAE2C", "#F8CF6A", "#D9861A"], out: ["#EDB23C", "#2266D4", "#1C9A5C", "#0CA3C6", "#7A55E0"] },
    face: { family: "Schibsted Grotesk", file: "themes/fonts/v2/meridian-schibsted.woff2", weight: 680, space: "-.032em", size: .915 },
  },
  nero: {
    theme: "nero", mode: "dark", name: "Prestige", tag: "", blurb: "Green-black marble, brass.",
    v: { bg: "#060D0A", bg2: "#13241B", ink: "#F2F4EE", soft: "#CDD6CE", muted: "#9FAEA4", line: "rgba(217,178,108,.24)", card: "#101B16", card2: "#17251E", accent: "#D9B26C", on: "#191105", link: "#F0D9A6", side: "#070F0B", glow: "rgba(217,178,108,.30)" },
    river: { in: ["#D9B26C", "#F6E3B4", "#A97F41"], out: ["#D9B26C", "#83ABF2", "#52CB8C", "#6CDDEE", "#CF92DE"] },
    face: { family: "Bodoni Moda", file: "themes/fonts/v2/nero-bodoni.woff2", weight: 520, space: "-.012em", size: .985 },
  },
  hashiya: {
    theme: "hashiya", mode: "light", name: "Imperial", tag: "", blurb: "Lapis, gold and paper.",
    v: { bg: "#F4ECDC", bg2: "#FFFAEE", ink: "#161B33", soft: "#34385A", muted: "#55536A", line: "rgba(162,122,30,.36)", card: "#FFFBF2", card2: "#FBF3E0", accent: "#24318F", on: "#FFF8E6", link: "#24318F", side: "#17256A", glow: "rgba(201,154,46,.40)" },
    river: { in: ["#CC9620", "#EBC25E", "#A27A1E"], out: ["#C99A2E", "#2E3FAE", "#2B7F55", "#2C97A0", "#9A4790"] },
    face: { family: "Markazi Text", file: "themes/fonts/v2/hashiya-markazi.woff2", weight: 620, space: "-.006em", size: 1.235 },
  },
};
export const LOOK_IDS = Object.keys(LOOKS);

// The look stored on this device.
export function readLook() {
  let theme = null, mode = null;
  try { theme = localStorage.getItem("pmo-theme"); mode = localStorage.getItem("pmo-mode"); } catch { /* a private window */ }
  return LOOKS[theme] ? theme : mode === "light" ? "original-light" : "original-dark";
}
export function writeLook(id) {
  const l = LOOKS[id] || LOOKS["original-dark"];
  try {
    if (l.theme) localStorage.setItem("pmo-theme", l.theme);
    else { localStorage.removeItem("pmo-theme"); l.mode === "light" ? localStorage.setItem("pmo-mode", "light") : localStorage.removeItem("pmo-mode"); }
    localStorage.removeItem("pmo-theme-cache");
  } catch { /* a private window */ }
}
