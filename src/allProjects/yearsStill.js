// The river of All Projects as a still picture on one ordinary canvas, for browsers without WebGL2 or once the living one
// has lost its context. Same layout, same colours, same answers to a choice; it only does not move.
import { clamp } from "./yearsLayout.js";

const rgba = (c, a) => `rgba(${c.map((v) => Math.round(clamp(v) * 255)).join(",")},${a})`, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export function mountStill(host) {
  const cv = document.createElement("canvas"), x = cv.getContext("2d"), st = { lit: [], lift: [], match: null, id: null }; let S = null;
  cv.setAttribute("aria-hidden", "true"); cv.style.cssText = "position:absolute;inset:0;pointer-events:none;display:block"; host.appendChild(cv);
  const draw = () => {
    const { L, colors, light, ground, rest } = S, q = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(L.W * q); cv.height = Math.round(L.H * q); cv.style.width = L.W + "px"; cv.style.height = L.H + "px"; x.setTransform(q, 0, 0, q, 0, 0);
    // a ribbon of one stream, from v0 to v1 across it (0..1), never thinner than least
    const white = [1, 1, 1], ribbon = (s, v0, v1, least, color) => {
      const g = st.lift[s.band] || 0, at = (p, side) => { const mid = (v0 + v1 - 1) * p.h, half = Math.max(least / 2, (v1 - v0) * p.h), o = mid + side * half + g * p.up; return [p.x + p.nx * o, p.y + p.ny * o]; };
      x.beginPath(); s.pts.forEach((p, i) => x[i ? "lineTo" : "moveTo"](...at(p, -1))); for (let i = s.pts.length - 1; i >= 0; i--) x.lineTo(...at(s.pts[i], 1)); x.closePath(); x.fillStyle = color; x.fill();
    };
    for (const pass of ["glow", "water"]) for (const s of L.strips) {
      const c = colors[s.band][0], on = st.match ? 0.12 : clamp(st.lit[s.band] ?? 1), warm = light ? 0 : clamp((c[0] - c[2]) * 1.3), quiet = light ? on : Math.max(on, 0.35 - 0.25 * warm), body = rgba(mix(mix(ground, light ? mix(rest, c, 0.22) : c, 0.18 - 0.12 * warm), mix(ground, c, light ? 1 : 0.82), light ? on : clamp((on - 0.1) / 0.9)), 1);
      if (pass === "glow") { x.save(); x.shadowBlur = 22 * q; x.shadowColor = rgba(c, light ? 0.28 : 0.55 * on); ribbon(s, 0, 1, 1.5, body); x.restore(); continue; }
      // the same threads before and after a stream parts: they belong to the year, not to the piece
      ribbon(s, 0, 1, 1.5, body); const n = s.w > 3 ? Math.round(L.w[s.band] / 2.3) : 0;
      for (let i = 1; i < n - 1; i++) { const v = (i + 0.5) / n, t = Math.sin(i * 12.9 + s.band * 4.1) * 0.5 + 0.5, d = (0.15 + t * 0.28) / n; ribbon(s, v - d, v + d, 0.6, t > 0.45 ? rgba(mix(c, white, light ? 0.45 : 0.4), quiet * (0.1 + 0.42 * t * Math.sin(v * Math.PI))) : rgba(mix(c, [0, 0, 0], light ? 0.35 : 0.55), quiet * 0.45)); }
      for (const t of s.threads) { const hot = t.row.id === st.id; if (hot || st.match?.has(t.row.id)) ribbon(s, t.v0, t.v1, hot ? 2.6 : 2, rgba(hot ? mix(c, light ? [0, 0, 0] : white, 0.6) : mix(c, white, light ? 0 : 0.25), 1)); }
    }
    // loose ends at the sources, and at the figures on a phone
    x.globalCompositeOperation = "destination-out"; for (const s of L.strips) if (s.part < 0) { const p = s.pts[0], e = s.pts[Math.min(5, s.pts.length - 1)], g = x.createLinearGradient(p.x, p.y, e.x, e.y); g.addColorStop(0, "#000"); g.addColorStop(1, "transparent"); const l = Math.hypot(e.x - p.x, e.y - p.y) || 1, ux = (e.x - p.x) / l, uy = (e.y - p.y) / l, h = p.h + 26; x.fillStyle = g; x.beginPath(); [[-30, -h], [l, -h], [l, h], [-30, h]].forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](p.x + ux * a - uy * b, p.y + uy * a + ux * b)); x.fill(); }
    if (S.end) { const g = x.createLinearGradient(0, L.H - S.end, 0, L.H); g.addColorStop(0, "transparent"); g.addColorStop(1, "#000"); x.fillStyle = g; x.fillRect(0, L.H - S.end, L.W, S.end); } x.globalCompositeOperation = "source-over";
  };
  return { set(s) { S = s; draw(); }, state(s) { const was = JSON.stringify([st.lit, st.lift, st.id]), m = st.match; for (const k of ["lit", "lift", "match", "id"]) if (k in s) st[k] = s[k]; if (S && (m !== st.match || was !== JSON.stringify([st.lit, st.lift, st.id]))) draw(); }, destroy() { cv.remove(); } };
}
