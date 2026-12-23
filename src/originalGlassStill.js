// The Original look's budget glass as one still picture on a 2D canvas: what a browser without WebGL2 shows, and what stays
// when the living glass (originalGlass.js) loses its context. Same scene, same tubes, one calm moment of the silk.
import { shape } from "./originalGlass.js";

const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), WHITE = [255, 255, 255];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// a strip of triangles back into a line of points, each with its side direction
function line(data) {
  const o = []; for (let i = 0; i + 28 <= data.length; i += 28) { const x0 = data[i], y0 = data[i + 1], x1 = data[i + 14], y1 = data[i + 15], q = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (x1 - x0) / q, ny = (y1 - y0) / q, d = data[i + 3]; o.push({ x: x0 - nx * d, y: y0 - ny * d, nx, ny, s: data[i + 2], h: data[i + 4], w: data[i + 5], a: data[i + 10], g: data[i + 11] }); }
  return o;
}

export function paintGlass(cv, S) {
  const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(S.w * dpr); cv.height = Math.round(S.H * dpr); const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
  const Q = shape(S), light = S.light, U = S.unit, wet = (s) => !S.dry.some((d) => s > d[0] + 6 * U && s < d[1]);
  const ribbon = (c, P, lo, hi) => { if (P.length < 2) return; c.beginPath(); P.forEach((p, i) => { const d = lo(p); c[i ? "lineTo" : "moveTo"](p.x + p.nx * d, p.y + p.ny * d); }); for (let i = P.length - 1; i >= 0; i--) { const p = P[i], d = hi(p); c.lineTo(p.x + p.nx * d, p.y + p.ny * d); } c.closePath(); };
  const parts = (P, ok) => { const o = []; let r = []; for (const p of P) { if (ok(p)) r.push(p); else if (r.length) { o.push(r); r = []; } } if (r.length) o.push(r); return o; };
  const deep = (c) => (light ? mix(c, [c[0] * 0.55, c[1] * 0.6, c[2] * 0.7], 0.5) : mix(c, [6, 16, 34], 0.42));
  // colour along the glass: the funnel has five, an arm has one
  const paintOf = (color, tone, a) => { if (color) return css(tone(color), a); const g = S.vertical ? ctx.createLinearGradient(0, S.oy, 0, S.oy + S.end) : ctx.createLinearGradient(0, 0, S.end, 0); for (let k = 0; k <= 48; k++) g.addColorStop(k / 48, css(tone(S.colorAt((k / 48) * S.end)), a)); return g; };

  const main = line(Q.tube), arms = Q.arms.map((a, i) => ({ P: line(a.data), color: S.arms[i].color, a })), all = [...arms.map((a) => [a.P, a.color, 0.4 + a.a.x1 * 0.01]), [main, null, 0]];
  // 1 · light around the glass (a shape drawn very small and enlarged is a blur every browser can do)
  const k = 1 / 12, sm = document.createElement("canvas"); sm.width = Math.max(4, Math.ceil(S.w * k)); sm.height = Math.max(4, Math.ceil(S.H * k)); const sc = sm.getContext("2d"); sc.scale(k, k);
  for (const [P, color] of all) for (const p of parts(P, (q) => q.g > 0.5 && wet(color ? -1e3 : q.s))) { ribbon(sc, p, (q) => -(q.h + q.w) - 3, (q) => q.h + q.w + 3); sc.fillStyle = color ? css(color, 0.8) : paintOf(null, (c) => c, 1); sc.fill(); }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; ctx.globalAlpha = light ? 0.30 : 0.42; ctx.drawImage(sm, 0, light ? 9 : 0, S.w, S.H); ctx.globalAlpha = 1;

  const tube = (P, color, seed, end = true) => {
    const glass = parts(P, (q) => q.g > 0.5);
    glass.forEach((p) => { ribbon(ctx, p, (q) => -(q.h + q.w), (q) => q.h + q.w); ctx.fillStyle = light ? "rgba(243,248,255,.86)" : "rgba(150,180,225,.10)"; ctx.fill(); });
    parts(P, (q) => q.a > 0.02 && wet(color ? -1e3 : q.s)).forEach((p) => {
      const L = p[p.length - 1].s - p[0].s, rounded = (q) => { const e = p[p.length - 1].s < (color ? 0 : S.end - 4) ? p[p.length - 1].s - q.s : 1e9; return end && e < q.h ? Math.sqrt(Math.max(0, q.h * q.h - (q.h - e) * (q.h - e))) : q.h; };
      ribbon(ctx, p, (q) => -rounded(q), rounded); ctx.save(); ctx.fillStyle = paintOf(color, (c) => (light ? mix(c, WHITE, 0.10) : c), 0.95); ctx.fill(); ctx.clip();
      const lay = (S.layers || [])[0]; if (!color && lay) { const q = p.filter((z) => z.s > lay.s0 && z.s < lay.s1); ribbon(ctx, q, (z) => z.h - lay.h, (z) => z.h); ctx.fillStyle = css(lay.color, 0.9); ctx.fill(); }
      for (let i = 0; i < 4; i++) for (const sg of [-1, 1]) { const e = 0.52 + i * 0.12; ribbon(ctx, p, (q) => sg * q.h * e, (q) => sg * q.h * 1.05); ctx.fillStyle = light ? paintOf(color, deep, 0.16) : "rgba(3,10,26,.17)"; ctx.fill(); }
      // silk: broad folds of light with long tapered ends
      const folds = Math.max(1, Math.round((color ? 1.6 : 9) * Math.min(1, L / (900 * U)) * 1.4)); for (let f = 0; f < folds; f++) { const c0 = p[0].s + (L * (f + 0.35 + 0.3 * Math.sin(f * 7 + seed))) / folds, half = (color ? L * 0.6 : 150 * U + 60 * U * Math.sin(f * 5)), lane = [-0.12, 0.42, 0.1, -0.42, 0.55, 0.22][(f + ((seed * 9) | 0)) % 6];
        for (let j = 0; j < 5; j++) { const wv = (q) => (lane + 0.16 * Math.sin((q.s - c0) / (62 * U) + f * 2)) * q.h, wd = (q) => q.h * (0.20 - j * 0.036) * smooth(1, 0.1, Math.abs(q.s - c0) / half); const z = p.filter((q) => Math.abs(q.s - c0) < half); ribbon(ctx, z, (q) => wv(q) - wd(q) * 0.7, (q) => wv(q) + wd(q) * 1.3); ctx.fillStyle = css(WHITE, light ? 0.16 : 0.095); ctx.fill(); } }
      ctx.restore();
    });
    glass.forEach((p) => {
      for (let j = 0; j < 4; j++) { const hw = 0.13 - j * 0.03; ribbon(ctx, p, (q) => (q.h + q.w) * (-0.5 - hw), (q) => (q.h + q.w) * (-0.5 + hw) + 0.4); ctx.fillStyle = css(WHITE, light ? 0.24 : 0.085); ctx.fill(); }
      for (const [d, a] of [[-1, 0.8], [1, 0.7]]) { ctx.beginPath(); p.forEach((q, i) => { const e = d * (q.h + q.w - 0.6); ctx[i ? "lineTo" : "moveTo"](q.x + q.nx * e, q.y + q.ny * e); }); ctx.lineWidth = 1.1; ctx.strokeStyle = paintOf(color, (c) => (light ? mix(mix(c, [30, 60, 105], 0.4), [0, 0, 0], 0.12) : mix(c, WHITE, 0.6)), a * (light ? 0.7 : 0.75)); ctx.stroke(); }
    });
  };
  tube(main, null, 0.2);
  arms.forEach((a, i) => { ctx.save(); const from = a.P.findIndex((q) => q.a > 0.6), P = a.P.slice(Math.max(0, from)); tube(P.filter((q) => q.a > 0.35), a.color, 0.5 + i * 0.3); ctx.restore(); });

  // 2 · the collars
  const ring = (x, y, rx, ry, bw, c, up, front) => { ctx.beginPath(); const a0 = up ? 0 : Math.PI / 2; ctx.ellipse(x, y, up ? ry : rx, up ? rx : ry, 0, front ? a0 : a0 + Math.PI, front ? a0 + Math.PI : a0 + Math.PI * 2);
    const g = up ? ctx.createLinearGradient(x - ry, 0, x + ry, 0) : ctx.createLinearGradient(0, y - ry, 0, y + ry), hi = mix(c, WHITE, 0.85), md = mix(c, WHITE, 0.15), lo = deep(c); g.addColorStop(0, css(md)); g.addColorStop(0.19, css(hi)); g.addColorStop(0.32, css(md)); g.addColorStop(0.6, css(lo)); g.addColorStop(0.83, css(mix(c, WHITE, 0.45))); g.addColorStop(1, css(lo)); ctx.globalAlpha = front ? 1 : 0.4; ctx.strokeStyle = g; ctx.lineWidth = bw * 2 * (front ? 1 : 0.8); ctx.stroke(); ctx.globalAlpha = 1; };
  for (const r of S.rings) { if (r.hide) continue; const [x, y] = Q.xy(r.s, 0); ring(x, y, r.rx, r.r, r.bw, r.color, S.vertical, false); ring(x, y, r.rx, r.r, r.bw, r.color, S.vertical, true); }
  if (S.mouth) { const h = Q.half(S.top0), R = h + Q.wall(S.top0), y = S.oy + S.top0; if (!S.mouth.dry) { ctx.beginPath(); ctx.ellipse(S.mid, y + 6, h, h * 0.17, 0, 0, 7); ctx.fillStyle = css(mix(S.mouth.color, WHITE, light ? 0.3 : 0.22)); ctx.fill(); } ctx.beginPath(); ctx.ellipse(S.mid, y, R - 0.5, R * 0.17, 0, 0, 7); ctx.lineWidth = 1.6; ctx.strokeStyle = css(light ? mix(S.mouth.color, [30, 60, 105], 0.4) : mix(S.mouth.color, WHITE, 0.55), 0.9); ctx.stroke(); }

  // 3 · vessels, their streams and levels; lying tubes where a card has no room for one
  for (const v of S.vials || []) {
    const c = v.color, x = v.x, top = v.at + v.top, fl = v.at + v.floor, bot = fl + v.base, R = v.a + v.wall, surf = fl - v.level * (fl - top), ry = v.a * 0.155;
    const cup = (r, y0, y1, rad) => { ctx.beginPath(); ctx.moveTo(x - r, y0); ctx.lineTo(x - r, y1 - rad); ctx.quadraticCurveTo(x - r, y1, x - r + rad, y1); ctx.lineTo(x + r - rad, y1); ctx.quadraticCurveTo(x + r, y1, x + r, y1 - rad); ctx.lineTo(x + r, y0); };
    const pool = ctx.createRadialGradient(x, 0, 0, x, 0, R * 1.25); pool.addColorStop(0, css(c, light ? 0.34 : 0.4)); pool.addColorStop(1, css(c, 0)); ctx.save(); ctx.translate(0, bot + 3); ctx.scale(1, 0.2); ctx.fillStyle = pool; ctx.fillRect(x - R * 1.3, -40, R * 2.6, 80); ctx.restore();
    cup(R, top, bot, 14); ctx.fillStyle = light ? "rgba(240,246,255,.75)" : "rgba(150,185,230,.10)"; ctx.fill();
    const g = ctx.createLinearGradient(x - v.w, 0, x + v.w, 0); g.addColorStop(0, css(c, 0.75)); g.addColorStop(0.3, css(mix(c, WHITE, 0.6))); g.addColorStop(0.55, css(c)); g.addColorStop(1, css(c, 0.75)); ctx.fillStyle = g; ctx.fillRect(x - v.w, v.at, v.w * 2, surf - v.at);
    cup(v.a, surf, fl, 11); const q = ctx.createLinearGradient(x - v.a, 0, x + v.a, 0); q.addColorStop(0, css(deep(c))); q.addColorStop(0.3, css(c)); q.addColorStop(0.72, css(mix(c, WHITE, 0.35))); q.addColorStop(1, css(deep(c))); ctx.fillStyle = q; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, surf, v.a, ry, 0, 0, 7); ctx.fillStyle = css(mix(c, WHITE, 0.45)); ctx.fill(); ctx.strokeStyle = css(mix(c, WHITE, 0.8), 0.7); ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, fl + v.base * 0.45, v.a * 0.55, 1.8, 0, 0, 7); ctx.fillStyle = css(mix(c, WHITE, 0.55), 0.7); ctx.fill();
    ctx.fillStyle = css(WHITE, light ? 0.7 : 0.2); ctx.fillRect(x - R * 0.78, top + 8, R * 0.2, fl - top - 20);
    cup(R - 0.5, top, bot, 14); ctx.strokeStyle = css(light ? mix(c, [30, 60, 105], 0.45) : mix(c, WHITE, 0.6), 0.6); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, top, R - 0.5, R * 0.155, 0, 0, 7); ctx.stroke();
  }
  for (const p of S.ports || []) { const r = p.w + S.wallAt(p.w) + 1.6; ring(p.x, p.y, Math.max(1.6, r * 0.2), r, 1.35, p.color, true, false); ring(p.x, p.y, Math.max(1.6, r * 0.2), r, 1.35, p.color, true, true); }
  for (const g of S.gauges || []) { const r = g.h, pill = (x, y, w, h) => { ctx.beginPath(); ctx.arc(x + h, y, h, Math.PI / 2, Math.PI * 1.5); ctx.arc(x + Math.max(h, w - h), y, h, -Math.PI / 2, Math.PI / 2); ctx.closePath(); }; pill(g.x, g.y, g.w, r); ctx.fillStyle = light ? "rgba(236,243,252,.9)" : "rgba(150,185,230,.12)"; ctx.fill(); if (g.level > 0) { pill(g.x + 1.6, g.y, Math.max(8, (g.w - 3.2) * g.level), r - 1.6); ctx.fillStyle = css(g.color); ctx.fill(); } ctx.fillStyle = css(WHITE, light ? 0.6 : 0.3); ctx.fillRect(g.x + r, g.y - r * 0.55, g.w - 2 * r, 1.6); pill(g.x, g.y, g.w, r); ctx.lineWidth = 1; ctx.strokeStyle = css(light ? mix(g.color, [30, 60, 105], 0.45) : mix(g.color, WHITE, 0.6), 0.6); ctx.stroke(); }
}
