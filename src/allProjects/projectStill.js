// The same picture as projectGlass.js, painted once on a 2D canvas, for a device without a graphics chip. Same geometry
// (pourScene.js), so the words around it fit either one.
import { shapePour, STRIDE } from "./pourScene.js";

const css = (c, a = 1) => `rgba(${c.map((v) => Math.round(v)).join(",")},${a})`, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), WHITE = [255, 255, 255], BLACK = [4, 12, 30];

export function paintPour(cv, S, hot = null) {
  const c = cv.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1); if (!c) return; cv.width = S.w * dpr; cv.height = S.h * dpr; cv.style.width = S.w + "px"; cv.style.height = S.h + "px"; c.scale(dpr, dpr);
  const Q = shapePour(S, S.v), { U, light, tanks } = S, cols = [S.colors[0], S.colors[1], S.v.over ? S.over : S.colors[2], S.colors[3]], dim = (i) => (hot == null || hot === i ? 1 : 0.86), line = light ? "rgba(38,66,104,.55)" : "rgba(214,232,255,.72)";
  // two corners of the strip → the point on the tube's axis between them, and the way across
  const read = (d) => { const o = []; for (let i = 0; i < d.length; i += STRIDE * 2) { const j = i + STRIDE, w = d[j + 3] - d[i + 3], nx = (d[j] - d[i]) / w, ny = (d[j + 1] - d[i + 1]) / w; o.push({ x: d[i] - nx * d[i + 3], y: d[i + 1] - ny * d[i + 3], nx, ny, s: d[i + 2], h: d[i + 4], R: d[i + 4] + d[i + 5], seen: d[i + 10], on: d[i + 11], b1: d[i + 14], b2: d[i + 15], part: d[i + 16] }); } return o; };
  const band = (pts, a, b, fill, alpha = 1) => { if (pts.length < 2) return; c.beginPath(); pts.forEach((p, i) => c[i ? "lineTo" : "moveTo"](p.x + p.nx * a(p), p.y + p.ny * a(p))); for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; c.lineTo(p.x + p.nx * b(p), p.y + p.ny * b(p)); } c.closePath(); c.globalAlpha = alpha; c.fillStyle = fill; c.fill(); c.globalAlpha = 1; };
  const edge = (pts, a, style, w) => { c.beginPath(); pts.forEach((p, i) => c[i ? "lineTo" : "moveTo"](p.x + p.nx * a(p), p.y + p.ny * a(p))); c.strokeStyle = style; c.lineWidth = w; c.stroke(); };
  const liquid = (pts, a, b, col, k) => { band(pts, a, b, css(mix(col, light ? WHITE : BLACK, light ? 0.06 : 0.14), 1), k); band(pts, (p) => a(p) + (b(p) - a(p)) * 0.18, (p) => a(p) + (b(p) - a(p)) * 0.46, css(mix(col, WHITE, 0.4), 0.55), k); band(pts, (p) => a(p) + (b(p) - a(p)) * 0.8, b, css(mix(col, BLACK, 0.45), 0.4), k); };
  c.lineJoin = "round";

  const all = read(Q.main), wet = all.filter((p) => p.s < Q.dry), glass = light ? "rgba(226,236,248,.75)" : "rgba(160,190,235,.10)";
  band(all, (p) => -p.R, (p) => p.R, glass);
  liquid(wet, (p) => -p.h, (p) => Math.max(-p.h, p.b2), cols[2], dim(2)); liquid(wet, (p) => p.b2, (p) => Math.max(p.b2, p.b1), cols[1], dim(1)); liquid(wet, (p) => p.b1, (p) => p.h, cols[0], dim(0));
  if (S.v.prior < 1) liquid(wet.filter((p) => p.part < 0.5), (p) => -p.h, (p) => p.h, cols[3], 1);
  const cut = (p) => Q.gaps.some((_, i) => !(i % 2) && p.s > Q.gaps[i] && p.s < Q.gaps[i + 1]); let run = []; const flush = () => { if (run.length > 1) edge(run, (p) => p.R - 0.6, line, 1.2); run = []; };
  edge(all, (p) => -p.R + 0.6, line, 1.2); all.forEach((p) => (cut(p) ? flush() : run.push(p))); flush();
  Q.arms.forEach((a, i) => { if (!a) return; const pts = read(a.data).filter((p) => p.seen > 0.6); liquid(pts, (p) => p.h, (p) => -p.h, cols[i], dim(i)); const down = pts.filter((p) => p.on > 0.5 && p.R - p.h > 0.4); edge(down, (p) => p.R - 0.6, line, 1.2); edge(down, (p) => -p.R + 0.6, line, 1.2); });

  tanks.forEach((t, i) => {
    const lvl = Math.min(0.985, S.v["l" + i]), R = t.a + t.wall, y = t.floor - (t.floor - t.top) * lvl, ry = t.a * 0.15, col = cols[i], k = dim(i), oval = (cx, cy, rx, r) => { c.beginPath(); c.ellipse(cx, cy, rx, r, 0, 0, Math.PI * 2); }, jet = Q.jets[i];
    c.beginPath(); c.roundRect(t.x - R, t.top, 2 * R, t.floor + t.base - t.top, [0, 0, 12 * U, 12 * U]); c.fillStyle = light ? "rgba(236,242,250,.6)" : "rgba(170,196,236,.07)"; c.fill();
    if (jet.w > 0.05) { c.globalAlpha = k; c.fillStyle = css(col); c.fillRect(t.x - jet.w, S.port, 2 * jet.w, Math.max(0, (lvl > 0 ? y : t.floor) - S.port)); c.globalAlpha = 1; }
    if (lvl > 0) { const g = c.createLinearGradient(t.x - t.a, 0, t.x + t.a, 0); g.addColorStop(0, css(mix(col, WHITE, 0.3))); g.addColorStop(0.24, css(col)); g.addColorStop(0.62, css(mix(col, BLACK, light ? 0.08 : 0.24))); g.addColorStop(1, css(mix(col, WHITE, 0.12))); c.globalAlpha = k; c.beginPath(); c.moveTo(t.x - t.a, y); c.lineTo(t.x - t.a, t.floor - 6); c.quadraticCurveTo(t.x - t.a, t.floor, t.x - t.a + 8, t.floor); c.lineTo(t.x + t.a - 8, t.floor); c.quadraticCurveTo(t.x + t.a, t.floor, t.x + t.a, t.floor - 6); c.lineTo(t.x + t.a, y); c.closePath(); c.fillStyle = g; c.fill(); oval(t.x, y, t.a, ry); c.fillStyle = css(mix(col, WHITE, 0.34)); c.fill(); c.strokeStyle = css(mix(col, WHITE, 0.75), 0.9); c.lineWidth = 1; c.stroke(); c.globalAlpha = 1; }
    c.strokeStyle = line; c.lineWidth = 1.3; c.beginPath(); c.moveTo(t.x - R + 0.6, t.top); c.lineTo(t.x - R + 0.6, t.floor + t.base - 12 * U); c.quadraticCurveTo(t.x - R + 0.6, t.floor + t.base, t.x - R + 12 * U, t.floor + t.base); c.lineTo(t.x + R - 12 * U, t.floor + t.base); c.quadraticCurveTo(t.x + R - 0.6, t.floor + t.base, t.x + R - 0.6, t.floor + t.base - 12 * U); c.lineTo(t.x + R - 0.6, t.top); c.stroke(); oval(t.x, t.top, R - 0.6, ry * 1.08); c.stroke();
    c.fillStyle = light ? "rgba(255,255,255,.75)" : "rgba(255,255,255,.13)"; c.beginPath(); c.roundRect(t.x - t.a * 0.8, t.top + ry * 1.6, t.a * 0.2, (t.floor - t.top) * 0.72, 6); c.fill();
  });
  Q.rings.forEach((r) => { if (r.o < 0.5) return; c.strokeStyle = css(mix(cols[r.c], light ? BLACK : WHITE, 0.3)); c.lineWidth = r.up ? 2.6 : 2.2; c.beginPath(); if (r.up) c.ellipse(r.x, r.y, r.R + 1.5, Math.max(1.6, r.R * 0.2), 0, 0, Math.PI * 2); else c.ellipse(r.x, r.y, Math.max(1.8, r.R * 0.115), r.R + 1.5, 0, 0, Math.PI * 2); c.stroke(); });
}
