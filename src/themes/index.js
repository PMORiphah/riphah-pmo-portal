// The optional themes (24 Nov 2026; production and /preview/). Each entry builds its theme on demand, so a build without
// themes (production) drops this folder entirely. Order = the order in the chooser.
import drawing from "./drawing.js";
import contour from "./contour.js";
import lightwell from "./lightwell.js";
import indigo from "./indigo.js";
import lathe from "./lathe.js";
import brick from "./brick.js";
import lantern from "./lantern.js";

import { V2_LOADERS } from "./v2/loaders.js";
import { V2_META } from "./v2/manifest.js";

export const THEMES = [drawing, contour, lightwell, indigo, lathe, brick, lantern];

// Version 2.0 themes (production since 2 Dec 2026): listed from the manifest, code loaded only when chosen.
export { V2_META };
export const isV2 = (key) => !!key && Object.prototype.hasOwnProperty.call(V2_LOADERS, key);
export const loadV2 = (key) => (isV2(key) ? V2_LOADERS[key]().then((m) => m.default) : Promise.reject(new Error("unknown theme " + key)));
