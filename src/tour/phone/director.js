// Runs the phone tour's pictures: puts the cards beside each other in one room, starts a picture's clock when its card is in
// front and winds it back when it has left, lets the assistant travel from card to card, and keeps the frame rate up.
import { createStage, GLOW, RING } from "./stage.js";
import { bot, clamp, lerp, step } from "./props.js";
import { air } from "./rooms.jsx";

const AWAY = { x: 7.5, y: 4.5, z: -3, s: .6, look: [-1, 0] };
const SCALES = [2, 1.6, 1.25, 1];                                          // sharpness on a slow phone, step by step

export function direct(canvas, k, pictures, { calm, person, onLost }) {
  const st = createStage(canvas, k, { onLost }); if (!st) return null;
  let full = false; try { full = localStorage.getItem("pmo-living-hq") === "1"; } catch { /* private window */ }
  const dpr = window.devicePixelRatio || 1, scales = SCALES.filter((s) => s <= dpr).concat(dpr < 1 ? [dpr] : []), n = pictures.length;
  const clocks = pictures.map(() => 0), sheets = new Map(); let box = [0, 0, 0], clock = 0, tap = null, level = st.soft && !full ? scales.length - 1 : 0;
  const fit = () => st.size(box[0], box[1], Math.min(dpr, scales[level] ?? 1), box[2]);
  // a card's flat pictures are drawn when it comes near and dropped when it is two cards away
  const sheetOf = (i) => { const p = pictures[i]; if (!p.pics) return null; if (!sheets.has(i)) sheets.set(i, st.sheet((add) => p.pics(add, k, person), p.wide, p.tall)); return sheets.get(i); };
  const tidy = (p) => { for (const [i, s] of sheets) if (Math.abs(i - p) > 2.01) { s.drop(); sheets.delete(i); } for (const i of [Math.round(p) + 1, Math.round(p) - 1]) if (i >= 0 && i < n && pictures[i].pics && !sheets.has(i)) { sheetOf(i); return; } };

  // slower than the shortest time a frame needs? then draw fewer pixels; a screen that simply refreshes slowly keeps them
  let seen = 0, sum = 0, last = 0, done = full;
  const watch = (ms) => { if (done || ms > 250) return; seen++; sum += ms; if (seen < 45) return; const mean = sum / seen; seen = sum = 0;
    if (last && mean > last * .88) { level--; done = true; fit(); } else if (mean > 21 && level < scales.length - 1) { last = mean; level++; fit(); } else { last = 0; if (mean < 18) done = level > 0; } };

  const shift = (d, w) => d * w - Math.sin(Math.PI * d) * w * .10;         // the picture trails the finger a little, then catches up
  // where the assistant stands; its ears and its raised hand stay clear of the edge of the screen
  const pose = (i, e, w) => { const g = i >= 0 && i < n && pictures[i].guide?.(e(i).t, k, e(i)); if (!g) return AWAY; const room = w / 2 * (21 - g.z) / 21 - .30 - g.s * 1.34; return { ...g, x: clamp(g.x, -Math.max(0, room), Math.max(0, room)) }; };
  function frame(dt, p, { end = 0 } = {}) {
    if (!calm) clock += dt; const f = st.frame(), w = Math.max(8.2, f.w * 1.02), top = f.low + f.h, front = clamp(Math.round(p), 0, n - 1);
    pictures.forEach((_, i) => { const d = Math.abs(i - p); if (d < .5) clocks[i] += dt; else if (d > .999) clocks[i] = 0; });
    const since = tap ? clock - tap.at : 99, about = (i) => ({ t: calm ? pictures[i].still ?? 5 : clocks[i], uv: sheets.get(i)?.uv || {}, tap: i === front ? since : 99, end, calm, ...person });
    // the assistant's own place on this card and the next, and where it is in between
    const i = Math.floor(clamp(p, 0, n - 1)), u = p - i, a = pose(i, about, f.w), b = u > .001 ? pose(i + 1, about, f.w) : a, q = step(u, .04, .96), arc = Math.sin(Math.PI * clamp(u)), pull = a === b ? 0 : arc, near = u < .5 ? a : b;
    const g = { x: lerp(a.x + shift(i - p, w), b.x + shift(i + 1 - p, w), u > .001 ? q : 0), y: lerp(a.y, b.y, q) + pull * .5, z: lerp(a.z, b.z, q) + pull * .8, s: lerp(a.s, b.s, q) }, look = near.look || [0, 0], hop = since < .7 ? Math.sin(Math.PI * since / .7) * .55 : 0;
    const toTap = tap && since < 1.1 ? 1 - step(since, .7, 1.1) : 0, eyes = [lerp(look[0], clamp((tap?.x ?? 0) / 3), toTap), lerp(look[1], clamp(((tap?.y ?? 0) - 3) / 3, -1), toTap)];
    const list = [{ x: 0, paint: (S) => { air(S, k, clock, p, top); if (since < .9) { const r = .5 + since * 3.4; S.mark(RING, tap.x, tap.y, 2.4, r, r, { c: k.c.gold, a: .8 * (1 - since / .9), k: .03 * (1 - since * .6), v: 1, face: "cam" }); S.mark(GLOW, tap.x, tap.y, 2.4, r, r, { c: k.c.gold, a: .5 * (1 - since / .9), face: "cam", add: k.dark }); } } }];
    for (let j = 0; j < n; j++) { const d = j - p; if (Math.abs(d) > .995) continue; const x = shift(d, w), e = about(j);
      list.push({ x, sheet: sheetOf(j), paint: (S) => { S.push(0, 0, 0, { ry: clamp(d, -1, 1) * -.22 }); pictures[j].paint(S, k, e.t, { ...e, uv: sheets.get(j)?.uv || {} }); S.pop();
        if (j === front && g.s > .05) { const y = g.y - pull * .1; S.layer(); S.shade(g.x - x, g.z, 1.7 * g.s, 1.2 * g.s, near.shadow ?? .9, Math.max(0, y)); bot(S, k, g.x - x, y, g.z, g.s, calm ? 1.2 : clock, { ...near, look: [clamp(eyes[0] + pull * .5, -1, 1), eyes[1]], tilt: (near.tilt || 0) - pull * .12, hop }); near.after?.(S); } } }); }
    const swing = calm ? [0, 0] : [Math.sin(clock * .55) * .42 * (1 - end), Math.sin(clock * .41 + 1) * .16 * (1 - end)];
    const ok = st.render(list, clock, { sway: swing, near: step(end, 0, 1) }); if (dt > 0) watch(dt * 1000); return ok;
  }
  return {
    frame, tidy, resize(w, h, inset) { box = [w, h, inset]; fit(); }, destroy: st.destroy,
    redraw() { for (const s of sheets.values()) s.drop(); sheets.clear(); },
    touch(px, py) { const f = st.frame(); tap = { x: (px / box[0] - .5) * f.w, y: f.low + (1 - py / box[1]) * f.h, at: clock }; },
    state: () => ({ scale: scales[level], soft: st.soft }),
  };
}
