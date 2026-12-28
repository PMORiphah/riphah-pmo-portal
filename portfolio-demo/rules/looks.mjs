// Rules for the six looks: their fonts and pictures are part of the page (src/demoLooks.js), no file is asked for.
export const LOOK_RULES = [
  // One page, one script: a look fetched "later" would sit behind the start screen in that script and not be ready when it is
  // asked for, so the four looks come in with the portal's other modules.
  ["looks: part of the script", /export const V2_LOADERS = \{[\s\S]*?\n\};/, `import signal from "./signal.js"; import meridian from "./meridian.js"; import nero from "./nero.js"; import hashiya from "./hashiya.js";
export const V2_LOADERS = Object.fromEntries(Object.entries({ signal, meridian, nero, hashiya }).map(([k, build]) => [k, () => Promise.resolve({ default: build })]));`],
  ["looks: font files", "url: `${import.meta.env.BASE_URL}themes/fonts/${file}`", "url: window.__DM_FILE__(`themes/fonts/${file}`)"],
  ["looks: Aqua figures", "url(${import.meta.env.BASE_URL}themes/fonts/v2/inter-tight.woff2)", 'url(${window.__DM_FILE__("themes/fonts/v2/inter-tight.woff2")})'],
  ["looks: Monsoon pictures", "`${import.meta.env.BASE_URL}themes/art/${name}.webp`", "window.__DM_FILE__(`themes/art/${name}.webp`)"],
  ["looks: headline font", "url('${import.meta.env.BASE_URL}themes/fonts/v2/signal-fraunces.woff2')", "url('${window.__DM_FILE__(\"themes/fonts/v2/signal-fraunces.woff2\")}')"],
  ["looks: picker pictures", "`${import.meta.env.BASE_URL}themes/looks/${look}.webp`", "window.__DM_FILE__(`themes/looks/${look}.webp`)"],
];
