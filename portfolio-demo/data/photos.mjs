// Site-visit pictures (Gallery, Site Visit): finished files in ../photos/<name>.jpg, rendered by us in 3D from
// ../photos/make (Blender's Cycles, every room, roof and machine is invented) and marked "Sample image" in a corner.
// The name of a picture is the `scene` of its row in gen.mjs.
import { readFileSync, existsSync, readdirSync } from "node:fs";
const DIR = new URL("../photos/", import.meta.url).pathname;

/** Names that have a finished picture. */
export const PHOTO_NAMES = readdirSync(DIR).filter(f => f.endsWith(".jpg")).map(f => f.slice(0, -4)).sort();

/** The finished picture as a Buffer, or null when there is none of that name. */
export const sitePhoto = (name) => existsSync(`${DIR}${name}.jpg`) ? readFileSync(`${DIR}${name}.jpg`) : null;
