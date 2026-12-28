// What the phone tour's room is made of in each of the six looks: the light, the floor, the glass, the metal and the
// colours of its objects. Everything comes from the look's own tokens; only the studio (how light falls) is set here.
import { activeTheme } from "../../themeBoot.js";
import { brandSerif } from "../../brandSerif.js";
import { BRAND, DATA, STAGE_META, STAGE_ORDER, STEP, TYPE } from "../../theme.js";

export const rgb = (h) => { const s = h.replace("#", ""), n = parseInt(s.length === 3 ? s.replace(/./g, "$&$&") : s.slice(0, 6), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const css = (c, a = 1) => `rgba(${c.map((v) => Math.round(v * 255)).join(",")},${a})`;
// words on colour: a colour deep enough for white words, and the ink that reads on one
const bright = (c) => c.reduce((s, v, i) => s + v ** 2.2 * [.213, .715, .072][i], 0);
export const under = (c, to = .17) => { while (bright(c) > to) { const m = (c[0] + c[1] + c[2]) / 3; c = c.map((v) => Math.max(0, (m + (v - m) * 1.05) * .96)); } return c; };
export const inkOn = (c) => (bright(c) > .19 ? "#0F1A2C" : "#FFFFFF");
export const ROSE = "#F472B6";                                                   // Patient Experience, as on the Benefits page

// sky, horizon, ground: the air a surface reflects · key, rim: the lamps · mirror: how clearly the floor reflects
const ROOM = {
  dark: { panel: "#1F4474", edge: "#9CCBFF", sheet: "#E3EEFB", sheetEdge: "#9CC3EE", sheetInk: "#14304F", deep: "#0C1D35", bot: ["#33567F", "#7FB4EE"], visor: "#050C17", eye: "#8FF1FF",
    light: { sky: [.30, .47, .74], horizon: [.09, .18, .33], ground: [.02, .05, .11], key: [.92, .96, 1], rim: [.50, .74, 1], gloss: 1 }, shadow: [0, .01, .04], shadeA: .62, mirror: .36 },
  light: { panel: "#FFFFFF", edge: "#7FA9D6", sheet: "#FFFFFF", sheetEdge: "#A9C4E2", sheetInk: "#173A5C", deep: "#163E66", bot: ["#F7FAFE", "#FFFFFF"], visor: "#0B1B31", eye: "#8FF1FF",
    light: { sky: [1, 1, 1], horizon: [.88, .93, .99], ground: [.66, .76, .89], key: [1, 1, 1], rim: [.78, .90, 1], gloss: .9 }, shadow: [.06, .17, .34], shadeA: .34, mirror: .10 },
  signal: { panel: "#21407F", edge: "#B4ECFB", sheet: "#E4EEFF", sheetEdge: "#A7C9FF", sheetInk: "#10244C", deep: "#0A173A", bot: ["#2D4C8C", "#9FDCF6"], visor: "#040A1C", eye: "#A5F2FF",
    light: { sky: [.24, .38, .72], horizon: [.20, .19, .36], ground: [.03, .05, .14], key: [1, .88, .66], rim: [.50, .84, 1], gloss: 1 }, shadow: [0, .01, .05], shadeA: .6, mirror: .52, ripple: true },
  meridian: { panel: "#F7FEFF", edge: "#2FA9BC", sheet: "#FFFFFF", sheetEdge: "#8ED3DC", sheetInk: "#0A3A49", deep: "#0B4A5C", bot: ["#F4FCFD", "#FFFFFF"], visor: "#06222E", eye: "#8FF6FF",
    light: { sky: [1, 1, 1], horizon: [.80, .95, .97], ground: [.45, .78, .85], key: [1, 1, .97], rim: [.66, 1, 1], gloss: .95 }, shadow: [.01, .27, .35], shadeA: .32, mirror: .16, ripple: true },
  nero: { panel: "#22382E", edge: "#F0D9A6", sheet: "#F1EBDA", sheetEdge: "#D9B26C", sheetInk: "#22301F", deep: "#0B1611", bot: ["#4A3F2B", "#F0D9A6"], visor: "#080704", eye: "#FFE7A8",
    light: { sky: [.46, .42, .30], horizon: [.11, .15, .12], ground: [.02, .04, .03], key: [1, .94, .80], rim: [1, .84, .52], gloss: 1 }, shadow: [0, .01, 0], shadeA: .66, mirror: .42 },
  hashiya: { panel: "#FFFBF0", edge: "#C99A2E", sheet: "#FFFCF3", sheetEdge: "#D8B25A", sheetInk: "#1B2566", deep: "#1C2A84", bot: ["#FFFBF1", "#FFF3D2"], visor: "#10184E", eye: "#FFE3A0",
    light: { sky: [1, 1, .97], horizon: [.95, .90, .79], ground: [.78, .66, .45], key: [1, .98, .90], rim: [1, .90, .66], gloss: .9 }, shadow: [.26, .17, .05], shadeA: .32, mirror: .08 },
};

// the face each look sets its big headings in
const HEAD = { signal: ["'Geist','Inter',system-ui,sans-serif", 680, "-0.022em", 1], meridian: ["'Schibsted Grotesk','Inter',sans-serif", 700, "-0.022em", 1], nero: ["'Bodoni Moda','Didot',serif", 600, "0", 1.02], hashiya: ["'Markazi Text',Georgia,serif", 600, "0", 1.24, .92] };

// the one bright button of each look, and the colour that marks where you are
const CTA = {
  dark: ["linear-gradient(180deg,#F6D08A,#E4AE50 58%,#D49A3C)", "#1B1204", "rgba(224,169,74,.75)", "#E9B65C"], light: ["linear-gradient(180deg,#3B8BD6,#2369B0 60%,#1C5A9A)", "#FFFFFF", "rgba(28,90,154,.6)", "#2369B0"],
  signal: ["linear-gradient(180deg,#FFE3A6,#FFCB6B 58%,#F0B450)", "#1A1203", "rgba(255,190,90,.7)", "#FFCB6B"], meridian: ["linear-gradient(180deg,#128398,#0B6377 60%,#0A5264)", "#FFFFFF", "rgba(10,82,100,.55)", "#0B6377"],
  nero: ["linear-gradient(180deg,#F0D9A6,#D9B26C 58%,#C39A54)", "#141004", "rgba(217,178,108,.55)", "#E3C07E"], hashiya: ["linear-gradient(180deg,#2F40A8,#1E2C86 60%,#182372)", "#FFF6DF", "rgba(30,44,134,.5)", "#24318F"],
};

const keyOf = (T) => activeTheme() || (T.mode === "light" ? "light" : "dark");
/** The bright button, for the invitation as well: the same one before the tour and in it. */
export const buttonOf = (T) => { const [background, color, glow] = CTA[keyOf(T)] || CTA[T.mode === "light" ? "light" : "dark"]; return { background, color, boxShadow: `inset 0 1px 0 rgba(255,255,255,.42),0 12px 26px -12px ${glow}` }; };

export function makeLook(T) {
  const key = keyOf(T), dark = T.mode !== "light", R = ROOM[key] || ROOM[dark ? "dark" : "light"], [family, weight, spacing, grow, lead = 1.12] = HEAD[key] || [brandSerif(), 600, "-0.012em", 1], [bg, ink, glow, worm] = CTA[key] || CTA[dark ? "dark" : "light"];
  const hex = { panel: R.panel, edge: R.edge, sheet: R.sheet, sheetEdge: R.sheetEdge, sheetInk: R.sheetInk, deep: R.deep, visor: R.visor, eye: R.eye, shell: R.bot[0], shellHi: R.bot[1],
    page: T.page, surface: T.surface, raised: T.surfaceRaised, text: T.text, soft: T.textSoft, muted: T.muted, gold: BRAND.gold, goldDeep: BRAND.goldDeep, blue: BRAND.blueBright, blueDeep: BRAND.blue, navy: BRAND.navy,
    su: STEP.su, df: STEP.df, approved: STEP.approved, released: STEP.released, paid: STEP.paid, green: DATA.positive, amber: DATA.warning, red: DATA.danger, info: DATA.info, cyan: DATA.cyan, violet: DATA.violet, neutral: DATA.neutral, rose: ROSE };
  hex.stage = STAGE_ORDER.map((id) => STAGE_META[id].color); hex.onPanel = dark ? "#FFFFFF" : hex.sheetInk;                       // words on a panel: light on dark glass, dark on pale glass
  const c = { stage: hex.stage.map(rgb) }; for (const id in hex) if (typeof hex[id] === "string" && hex[id][0] === "#") c[id] = rgb(hex[id]);
  return { key, dark, hex, c, light: R.light, shadow: R.shadow, shadeA: R.shadeA, mirror: R.mirror, ripple: R.ripple, title: { fontFamily: family, fontWeight: weight, letterSpacing: spacing }, grow, lead, display: family, body: TYPE.body.fontFamily, cta: { bg, ink, glow, worm } };
}
