// The river of All Projects as a still picture on one ordinary canvas, for browsers without WebGL2 or once the living one
// has lost its context. Same layout, same colours, same answers to a choice; it only does not move.
import { clamp } from "./yearsLayout.js";

const rgba = (c, a) => `rgba(${c.map((v) => Math.round(clamp(v) * 255)).join(",")},${a})`, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export function mountStill(host) {
  const cv = document.createElement("canvas"), x = cv.getContext("2d"), st = { lit: [], lift: [], match: null, id: null }; let S = null;
  cv.setAttribute("aria-hidden", "true"); cv.style.cssText = "position:absolute;inset:0;pointer-events:none;display:block"; host.appendChild(cv);
  const draw = () => {
    const { L, colors, light, ground, rest } = S, q = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(L.W * q); cv.height = Math.round(L.H * q); cv.style.width = L.W + "px"; cv.style.height = L.H + "px"; x.setTransform(q, 0, 0, q, 0, 0); x.lineCap = "butt"; x.lineJoin = "round";
    const white = [1, 1, 1], path = (s, d) => { const g = st.lift[s.band] || 0; x.beginPath(); s.pts.forEach((p, i) => { const o = d(p) + g * p.up; x[i ? "lineTo" : "moveTo"](p.x + p.nx * o, p.y + p.ny * o); }); };
    for (const pass of ["glow", "water"]) for (const s of L.strips) {
      const c = colors[s.band][0], lit = clamp(st.lit[s.band] ?? 1), on = st.match ? 0.12 : lit, w = Math.max(1.5, s.w), body = mix(mix(ground, mix(rest, c, 0.22), 0.18), mix(ground, c, light ? 1 : 0.82), on);
      if (pass === "glow") { x.save(); x.shadowBlur = 22 * q; x.shadowColor = rgba(c, light ? 0.28 : 0.55 * on); path(s, () => 0); x.lineWidth = w; x.strokeStyle = rgba(body, 1); x.stroke(); x.restore(); continue; }
      path(s, () => 0); x.lineWidth = w + 0.6; x.strokeStyle = rgba(body, 1); x.stroke();
      for (let y = 1.2, i = 0; y < w - 0.6 && w > 3; y += 2.3, i++) { const t = Math.sin(i * 12.9 + s.row * 4.1) * 0.5 + 0.5, f = Math.sin((y / w) * Math.PI); path(s, (p) => (y / w - 0.5) * p.h * 2); x.lineWidth = 0.7 + t * 1.3; x.strokeStyle = t > 0.45 ? rgba(mix(c, white, light ? 0.45 : 0.4), on * (0.1 + 0.42 * t * f)) : rgba(mix(c, [0, 0, 0], light ? 0.35 : 0.55), on * 0.45); x.stroke(); }
      for (const t of s.threads) { const hot = t.row.id === st.id; if (!hot && !st.match?.has(t.row.id)) continue; path(s, (p) => ((t.v0 + t.v1) / 2 - 0.5) * p.h * 2); x.lineWidth = Math.max(hot ? 2.6 : 2, (t.v1 - t.v0) * w); x.strokeStyle = rgba(hot ? mix(c, light ? [0, 0, 0] : white, 0.6) : mix(c, white, light ? 0 : 0.25), 1); x.stroke(); }
    }
    // loose ends at the sources, and at the figures on a phone
    x.globalCompositeOperation = "destination-out"; for (const s of L.strips) if (s.part < 0) { const p = s.pts[0], e = s.pts[Math.min(5, s.pts.length - 1)], g = x.createLinearGradient(p.x, p.y, e.x, e.y); g.addColorStop(0, "#000"); g.addColorStop(1, "transparent"); const l = Math.hypot(e.x - p.x, e.y - p.y) || 1, ux = (e.x - p.x) / l, uy = (e.y - p.y) / l, h = p.h + 26; x.fillStyle = g; x.beginPath(); [[-30, -h], [l, -h], [l, h], [-30, h]].forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](p.x + ux * a - uy * b, p.y + uy * a + ux * b)); x.fill(); }
    if (S.end) { const g = x.createLinearGradient(0, L.H - S.end, 0, L.H); g.addColorStop(0, "transparent"); g.addColorStop(1, "#000"); x.fillStyle = g; x.fillRect(0, L.H - S.end, L.W, S.end); } x.globalCompositeOperation = "source-over";
  };
  return { set(s) { S = s; draw(); }, state(s) { const was = JSON.stringify([st.lit, st.lift, st.id]), m = st.match; for (const k of ["lit", "lift", "match", "id"]) if (k in s) st[k] = s[k]; if (S && (m !== st.match || was !== JSON.stringify([st.lit, st.lift, st.id]))) draw(); }, destroy() { cv.remove(); } };
}
