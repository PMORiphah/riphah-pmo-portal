// The film set as a finished picture, for a browser without WebGL2: same numbers as artEngine.js, painted once each time they change.
const TIP = 1.4005;
/** The outline of the crest's arch (an SVG path): foot, leg, round shoulder, flame tip, and down again. */
export const archPath = (x, half, leg, floor) => { const s = floor - leg * half, a = half.toFixed(2), b = (3.0577 * half).toFixed(2), p = (i, j) => `${(x + i * half).toFixed(2)} ${(s - j * half).toFixed(2)}`;
  return `M${(x - half).toFixed(2)} ${floor.toFixed(2)}L${p(-1, 0)}A${a} ${a} 0 0 1 ${p(-0.6018, 0.7986)}A${b} ${b} 0 0 0 ${p(0, TIP)}A${b} ${b} 0 0 0 ${p(0.6018, 0.7986)}A${a} ${a} 0 0 1 ${p(1, 0)}L${(x + half).toFixed(2)} ${floor.toFixed(2)}`; };

export function createStill(canvas, start) {
  const g = canvas.getContext("2d"), V = { ...start }; let W = 1, H = 1, D = 1, changed = true;
  const down = (y0, y1, ...stops) => { const l = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([at, c]) => l.addColorStop(at, c)); return l; };
  const one = (x, half, leg, thick, drawn, light, bed) => {
    const path = new Path2D(archPath(x, half, leg, V.floor)), top = V.floor - (leg + TIP) * half, len = (leg + 0.925 + 0.854) * half;
    g.save(); g.clip(path); g.fillStyle = down(top, V.floor, [0, "#020814"], [1, "#081A3A"]); g.fillRect(x - half, top, half * 2, V.floor - top); g.fillStyle = down(V.floor - half * 1.1, V.floor, [0, "rgba(200,110,20,0)"], [1, `rgba(255,190,96,${0.75 * bed})`]); g.fillRect(x - half, top, half * 2, V.floor - top); g.restore();
    g.lineWidth = thick * 2; g.lineCap = "butt"; g.strokeStyle = "rgba(120,160,220,.28)"; g.stroke(path);
    if (drawn > 0.01) for (const side of [-1, 1]) { g.save(); g.beginPath(); g.rect(side < 0 ? 0 : x, 0, side < 0 ? x : W, V.floor); g.clip(); g.setLineDash(side < 0 ? [len * drawn, 1e5] : [0, len * (2 - drawn), len * drawn, 1e5]); g.globalAlpha = light;
      g.shadowColor = "rgba(236,140,30,.9)"; g.shadowBlur = thick * 3.4 * D; g.strokeStyle = down(top, V.floor, [0, "#FFE9B8"], [0.4, "#EFAE52"], [1, "#D98B2B"]); g.stroke(path); g.shadowBlur = 0; g.lineWidth = thick * 0.5; g.strokeStyle = "rgba(255,246,218,.75)"; g.stroke(path); g.lineWidth = thick * 2; g.restore(); }
  };
  const draw = () => {
    if (!changed) return; changed = false; g.setTransform(D, 0, 0, D, 0, 0); g.fillStyle = down(0, V.floor, [0, "#020613"], [0.6, "#041231"], [1, "#0C348F"]); g.fillRect(0, 0, W, V.floor);
    if (V.al > 0.01) { g.lineWidth = 1.2; for (const [k, a] of [[1.17, 0.34], [1.36, 0.26], [1.6, 0.18]]) { g.strokeStyle = `rgba(80,130,225,${a * V.rings})`; g.stroke(new Path2D(archPath(V.ax, V.aw * k, V.leg, V.floor))); } one(V.ax, V.aw, V.leg, V.ar, V.ad, V.al, V.rise); }
    if (V.rl > 0.01) for (let i = 0; i < 6; i++) one(V.rx + i * V.rp, V.rw, V.rleg, V.rr, V["d" + i], V.rl, 0.55 * V["l" + i] + 0.45 * V["h" + i]);
    g.save(); g.beginPath(); g.rect(0, V.floor, W, H - V.floor); g.clip(); g.fillStyle = "#030A1C"; g.fillRect(0, V.floor, W, H); g.translate(0, 2 * V.floor); g.scale(1, -1); g.globalAlpha = 0.42; g.drawImage(canvas, 0, 0, canvas.width, V.floor * D, 0, 0, W, V.floor); g.restore();
    g.fillStyle = down(V.floor, H, [0, "rgba(2,6,16,0)"], [1, "rgba(2,6,16,.9)"]); g.fillRect(0, V.floor, W, H);
  };
  return { gl: null, V, size(w, h, dpr) { W = w; H = h; D = dpr; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); changed = true; }, to(goal) { Object.assign(V, goal); changed = true; }, step() {}, draw };
}
