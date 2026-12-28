// Portfolio demo: the files of the six looks (fonts and pictures) are part of this one page. The build puts them in as
// data: addresses; here each becomes a blob: address the first time it is asked for. Loaded before the portal's looks.
// The pictures in the picker are taken from this demo itself (../looks, tests/looks.mjs), never the real portal's.
const FILES = { ...import.meta.glob("../../public/themes/{fonts/v2,art}/*.{woff2,webp}", { eager: true, query: "?inline", import: "default" }),
  ...import.meta.glob("../looks/*.webp", { eager: true, query: "?inline", import: "default" }) };
const made = {};
window.__DM_FILE__ = (path) => {
  const key = path.startsWith("themes/looks/") ? "../looks/" + path.slice(13) : "../../public/" + path;
  if (made[key]) return made[key];
  const uri = FILES[key];
  if (!uri) return "data:,";
  // Fonts stay data: (the page's own security rules allow fonts only from there); pictures become blob: addresses.
  if (/\.woff2$/.test(path)) return (made[key] = uri);
  const [head, b64] = uri.split(","), bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return (made[key] = URL.createObjectURL(new Blob([bytes], { type: head.slice(5).replace(/;.*$/, "") })));
};
