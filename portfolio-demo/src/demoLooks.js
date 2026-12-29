// Portfolio demo: the files of the six looks (fonts and pictures) are part of this one page, in parcels the page's first
// script has opened (src/start/early.js; build.mjs puts them in). Here the portal's looks ask for them by name. Loaded
// before those looks. The pictures in the picker are taken from this demo itself (../looks, tests/looks.mjs), never from
// the real portal.
window.__DM_FILE__ = (path) => window.__FRONT__?.file(path) || "data:,";

// ── reading on colours (rules/contrast.mjs) ──
const parts = (c) => { const s = String(c || "").trim(), h = /^#([0-9a-f]{6})/i.exec(s), m = /^rgba?\(([^)]+)\)/.exec(s);
  return h ? [0, 2, 4].map((i) => parseInt(h[1].slice(i, i + 2), 16)) : m ? m[1].split(",").slice(0, 3).map(Number) : null; };
const light = (p) => p.reduce((a, v, i) => a + [.2126, .7152, .0722][i] * (v / 255 <= .03928 ? v / 255 / 12.92 : ((v / 255 + .055) / 1.055) ** 2.4), 0);
const kept = new Map(), once = (k, f) => { if (!kept.has(k)) kept.set(k, f()); return kept.get(k); };
const hex = (p) => "#" + p.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
/** Dark ink or white: whichever reads better on a shape of this colour (a white the style sheets of the looks do not repaint). */
window.__dmInk = (shape) => once(`i${shape}`, () => { const p = parts(shape); return p && light(p) > .21 ? "#08111C" : "#FFFFFE"; });
/** The same hue, mixed with white until it has this contrast on a tinted panel of a dark look. */
window.__dmWord = (c, need) => once(`w${need}${c}`, () => { let p = parts(c); if (!p) return c;
  if ((light(p) + .05) / .075 >= need) return c;
  for (let i = 0; i < 60 && (light(p) + .05) / .075 < need; i++) p = p.map((v) => v + (255 - v) * .04);
  return hex(p); });
window.__dmLit = (c) => window.__dmWord(c, 7);
/** A button's colour: as it is, or a shade deeper where white words on it would be just too faint. */
window.__dmKey = (c, always) => once(`k${always}${c}`, () => { let p = parts(c); if (!p || (!always && light(p) > .21)) return c;
  if (1.05 / (light(p) + .05) >= 4.6) return c;
  while (1.05 / (light(p) + .05) < 4.6) p = p.map((v) => v * .98);
  return hex(p); });
