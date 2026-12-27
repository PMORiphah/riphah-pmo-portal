// One colour per year of the river: a run through the look's own hues from the oldest year to the last one, and gold for this
// year. Worked out in OKLab, so the steps look even, and a colour the screen cannot show loses chroma rather than its hue.
export const hex = (c) => [1, 3, 5].map((i) => parseInt(String(c).slice(i, i + 2), 16) / 255);
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055);
const lab = (c) => { const [r, g, b] = c.map(lin), l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
const raw = ([L, a, b]) => { const l = (L + 0.3963 * a + 0.2158 * b) ** 3, m = (L - 0.1056 * a - 0.0639 * b) ** 3, s = (L - 0.0895 * a - 1.2915 * b) ** 3; return [4.0767 * l - 3.3077 * m + 0.231 * s, -1.2684 * l + 2.6098 * m - 0.3413 * s, -0.0042 * l - 0.7034 * m + 1.7076 * s].map(gam); };
const rgb = ([L, a, b]) => { let k = 1, c = raw([L, a, b]); while (k > 0 && c.some((v) => v < -0.003 || v > 1.003)) c = raw([L, a * (k -= 0.03), b * k]); return c.map((v) => Math.min(1, Math.max(0, v))); };
export const css = (c) => "#" + c.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** years: [{ now, size }], oldest first · stops: the look's hues in order → [[main, companion], …] as 0..1 rgb; .css: the main ones.
 *  Half by place, half by size: the wide late years do not all end up in the last hue. */
export function palette(years, stops, gold, light) {
  const tune = (c) => { const [L, a, b] = Array.isArray(c) ? mix(lab(hex(c[0])), lab(hex(c[1])), c[2]) : lab(hex(c)), k = light ? 1.1 : 1.16; return [light ? Math.min(L * 1.08, 0.69) : Math.min(0.8, Math.max(L, 0.705)), a * k, b * k]; };
  const S = stops.map(tune), G = tune(gold), old = years.filter((y) => !y.now), all = old.reduce((t, y) => t + y.size, 0) || 1; let before = 0;
  const place = old.map((y, i) => { const t = (i / Math.max(1, old.length - 1) + (before + y.size / 2) / all) / 2; before += y.size; return t; }), a0 = place[0] || 0, a1 = place[place.length - 1] || 1; let k = 0;
  const at = (x) => { const f = Math.min(0.9999, Math.max(0, x)) * (S.length - 1), i = f | 0; return mix(S[i], S[i + 1], f - i); };
  const out = years.map((y) => { if (y.now) return [rgb(G), rgb([G[0] - 0.05, G[1] + 0.035, G[2]])]; const t = (place[k++] - a0) / (a1 - a0 || 1); return [rgb(at(t)), rgb(at(t > 0.72 ? t - 0.24 : t + 0.2))]; });
  out.css = out.map(([c]) => css(c)); return out;
}
