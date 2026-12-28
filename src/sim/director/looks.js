// The six looks of the portal as the film shows them (scene 22): their keys, names and tall pictures. scripts/check/looks.cjs makes the pictures.
import { V2_META } from "../../themes/v2/manifest.js";

export const LOOKS = [["original-light", "Original light"], ["original-dark", "Original dark"], ...V2_META.map((t) => [t.key, t.name])];
export const tall = (key) => `${import.meta.env.BASE_URL}themes/looks/tall/${key}.webp`;
const kept = [];
/** Loads and decodes them before the start; they are kept, so that none is ever late. */
export const loadLooks = () => Promise.all(LOOKS.map(([key]) => { const i = new Image(); i.src = tall(key); kept.push(i); return i.decode().catch(() => null); }));
