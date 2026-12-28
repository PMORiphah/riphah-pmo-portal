// An uploaded logo, made ready for the portal. Logos arrive in every shape: white on nothing, dark on a white rectangle, a
// photo of a sign. readLogo() looks at the picture itself (in this browser, nothing is sent), takes a plain white or black
// ground away, cuts the empty margins, makes it small enough to keep, and works out how it reads best on a dark and on a
// light side menu:
//   own     in its own colours            white   as a white silhouette (dark mark, dark menu)
//   ink     as a dark silhouette (white mark, light menu)
//   plate   in its own colours on a small light (or dark) plate, where neither would read
//   tile    a picture without a free outline (a photo, a coloured square): as it is, with soft corners
const lum = (r, g, b) => { const c = [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const MENU = 0.018, PAPER = 0.98;                       // how light the side menus are (the darkest and the lightest look)
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
export const LOGO_TYPES = /^image\/(png|jpe?g|svg\+xml|webp)$/;
export const LOGO_LIMIT = 6 * 1024 * 1024;

const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("unreadable")); i.src = src; });
const text = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

/** file → { logo: data address, logoHow: { dark, light }, logoRatio: width / height }. Throws "unreadable" when it is no picture. */
export async function readLogo(file) {
  const src = await text(file), img = await load(src);
  // An SVG without a size of its own is drawn large and measured afterwards.
  const iw = img.naturalWidth || 640, ih = img.naturalHeight || 320, k = Math.min(/svg/.test(file.type) ? 8 : 1, 720 / iw, 480 / ih);
  const W = Math.max(1, Math.round(iw * k)), H = Math.max(1, Math.round(ih * k));
  const cv = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = cv.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, W, H);
  let d;
  try { d = g.getImageData(0, 0, W, H); } catch { return { logo: src, logoHow: { dark: "plate", light: "own" }, logoRatio: W / H }; }
  const p = d.data, n = W * H, at = (x, y) => (y * W + x) * 4;

  // ── is there a ground? ──
  let clear = 0; for (let i = 3; i < p.length; i += 4) if (p[i] < 24) clear++;
  let free = clear / n > 0.02;                          // it has an outline of its own
  if (!free) {
    const edge = []; for (let x = 0; x < W; x++) edge.push(at(x, 0), at(x, H - 1)); for (let y = 1; y < H - 1; y++) edge.push(at(0, y), at(W - 1, y));
    const near = (to) => edge.filter((i) => Math.max(Math.abs(p[i] - to), Math.abs(p[i + 1] - to), Math.abs(p[i + 2] - to)) < 22).length / edge.length;
    const white = near(255) > 0.94, black = !white && near(0) > 0.94;
    if (white || black) {
      let ground = 0; for (let i = 0; i < p.length; i += 4) if (white ? Math.min(p[i], p[i + 1], p[i + 2]) > 233 : Math.max(p[i], p[i + 1], p[i + 2]) < 22) ground++;
      if (ground / n > 0.18) {
        // the ground becomes clear, soft edges stay soft (a colour over white or black is worked back to colour and cover)
        for (let i = 0; i < p.length; i += 4) {
          const r = p[i], q = p[i + 1], b = p[i + 2];
          let a = white ? (255 - Math.min(r, q, b)) / 255 : Math.max(r, q, b) / 255;
          a = Math.max(0, (a - 0.045) / 0.955);         // the noise a JPG leaves in a plain ground
          if (a <= 0.004) { p[i + 3] = 0; continue; }
          const un = (v) => Math.max(0, Math.min(255, white ? (v - (1 - a) * 255) / a : v / a));
          p[i] = un(r); p[i + 1] = un(q); p[i + 2] = un(b); p[i + 3] = Math.round(a * 255);
        }
        free = true;
      }
    }
  }

  // ── cut the empty margins ──
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (p[at(x, y) + 3] > 14) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) throw new Error("unreadable");           // nothing to see in it
  const w = x1 - x0 + 1, h = y1 - y0 + 1;

  // ── what does it look like? ──
  let mass = 0, onDark = 0, onLight = 0, pale = 0, deep = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = at(x, y), a = p[i + 3] / 255; if (a < 0.35) continue;
    const L = lum(p[i], p[i + 1], p[i + 2]); mass += a;
    if (contrast(L, MENU) >= 3) onDark += a; if (contrast(L, PAPER) >= 2.2) onLight += a;
    if (L > 0.62) pale += a; else if (L < 0.3) deep += a;
  }
  const full = mass / (w * h);
  const solid = !free || full > 0.94;                   // fills its rectangle: there is no silhouette to show
  const mixed = pale / mass > 0.1 && deep / mass > 0.1; // light letters in a dark shape, or the other way: a silhouette would lose them
  const logoHow = {
    dark: solid ? "tile" : onDark / mass > 0.86 ? "own" : mixed ? "plate" : "white",
    light: solid ? "tile" : onLight / mass > 0.8 ? "own" : mixed ? "plate" : "ink",
  };

  g.putImageData(d, 0, 0);
  const s = Math.min(1, 480 / w, 240 / h), out = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) });
  const o = out.getContext("2d"); o.imageSmoothingQuality = "high"; o.drawImage(cv, x0, y0, w, h, 0, 0, out.width, out.height);
  let logo = out.toDataURL("image/png");
  if (logo.length > 160_000) { const small = out.toDataURL("image/webp", 0.9); if (/^data:image\/webp/.test(small)) logo = small; }
  return { logo, logoHow, logoRatio: Math.round((w / h) * 100) / 100 };
}
