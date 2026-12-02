// Version 2.0 themes (production since 2 Dec 2026). Each theme is its own chunk, downloaded only when it is chosen,
// so people on the Original (or an earlier theme) never load them. Order = the order in the chooser under "Version 2.0".
// Adding a theme: add a line here, then run node scripts/themes/make-v2-manifest.mjs.
export const V2_LOADERS = {
  obsidian: () => import("./obsidian.js"),
  meridian: () => import("./meridian.js"),
  nero: () => import("./nero.js"),
  margalla: () => import("./margalla.js"),
  kashi: () => import("./kashi.js"),
  folio: () => import("./folio.js"),
  observatory: () => import("./observatory.js"),
  aurora: () => import("./aurora.js"),
  hashiya: () => import("./hashiya.js"),
  signal: () => import("./signal.js"),
};
