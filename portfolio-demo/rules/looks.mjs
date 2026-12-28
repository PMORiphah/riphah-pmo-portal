// Rules for the six looks: their fonts and pictures are part of the page (src/demoLooks.js), no file is asked for.
export const LOOK_RULES = [
  ["looks: font files", "url: `${import.meta.env.BASE_URL}themes/fonts/${file}`", "url: window.__DM_FILE__(`themes/fonts/${file}`)"],
  ["looks: Aqua figures", "url(${import.meta.env.BASE_URL}themes/fonts/v2/inter-tight.woff2)", 'url(${window.__DM_FILE__("themes/fonts/v2/inter-tight.woff2")})'],
  ["looks: Monsoon pictures", "`${import.meta.env.BASE_URL}themes/art/${name}.webp`", "window.__DM_FILE__(`themes/art/${name}.webp`)"],
  ["looks: headline font", "url('${import.meta.env.BASE_URL}themes/fonts/v2/signal-fraunces.woff2')", "url('${window.__DM_FILE__(\"themes/fonts/v2/signal-fraunces.woff2\")}')"],
  ["looks: picker pictures", "`${import.meta.env.BASE_URL}themes/looks/${look}.webp`", "window.__DM_FILE__(`themes/looks/${look}.webp`)"],
];
