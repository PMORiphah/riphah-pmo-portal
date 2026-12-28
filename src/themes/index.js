// The portal's looks (23 Dec 2026, PMO): the Original (light and dark) plus four living themes, each with its own
// living budget on the dashboard (src/living/views.js). Listed from the manifest; a theme's code loads only when chosen.
import { V2_LOADERS } from "./v2/loaders.js";
import { V2_META } from "./v2/manifest.js";

export { V2_META };
export const isTheme = (key) => !!key && Object.prototype.hasOwnProperty.call(V2_LOADERS, key);
export const loadTheme = (key) => (isTheme(key) ? V2_LOADERS[key]().then((m) => m.default) : Promise.reject(new Error("unknown theme " + key)));
