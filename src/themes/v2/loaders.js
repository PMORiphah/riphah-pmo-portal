// The four living themes. Each is its own chunk, downloaded only when it is chosen, so people on the Original never
// load them. Order = the order in the theme picker.
// Adding a theme: add a line here, then run node scripts/themes/make-v2-manifest.mjs.
export const V2_LOADERS = {
  signal: () => import("./signal.js"),
  meridian: () => import("./meridian.js"),
  nero: () => import("./nero.js"),
  hashiya: () => import("./hashiya.js"),
};
