// Small flat drawings laid on the phone tour's glass: photos from a building site, the portal in each of its looks, the
// lines of a page. Drawn once when their card comes near (stage.js, sheet).
import { box, hash, say, sheen, TAU } from "./props.js";
import { themeList } from "../../themeBoot.js";

const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
// n lines of writing, seen from too far to read
export const lines = (g, x, y, w, n, size, color, gap = 2.2) => { for (let i = 0; i < n; i++) box(g, x, y + i * size * gap, w * (n > 1 && i === n - 1 ? .58 : 1 - .14 * hash(i + n)), size, size / 2, color); };
export const tint = (g, w, h, c0, c1, r = 0) => box(g, 0, 0, w, h, r, sheen(g, 0, 0, w * .4, h, c0, c1));

// Photos from the site, 160 x 120, filling w x h: 0 a frame and its crane in the evening · 1 the finished front · 2 a room being fitted out · 3 the foundations
const PHOTO = [
  (g) => { g.fillStyle = sheen(g, 0, 0, 0, 120, "#1D3C70", "#7C6C95", "#F19A62", "#FFD79A"); g.fillRect(-60, -60, 280, 240); dot(g, 112, 76, 26, "rgba(255,240,200,.35)"); dot(g, 112, 76, 14, "#FFF3CF"); poly(g, "#4A4468", [-60, 98], [20, 88], [70, 96], [130, 90], [220, 97], [220, 180], [-60, 180]);
    const c = "#1B2740"; for (let i = 0; i < 4; i++) { box(g, 16, 30 + i * 21, 74, 5, 1, c); for (let j = 0; j < 4; j++) { box(g, 18 + j * 22, 30, 4.5, 96, 1, c); if (hash(i * 5 + j) > .45 && j < 3) box(g, 25 + j * 22, 40 + i * 21, 11, 7, 1, "#FFD27A"); } }
    line(g, c, 3, [124, 8], [124, 122]); line(g, c, 2.4, [62, 14], [152, 14]); line(g, c, 1.3, [124, 3], [66, 13]); line(g, c, 1.3, [124, 3], [148, 13]); box(g, 143, 14, 9, 8, 1, c); line(g, c, 1.2, [78, 15], [78, 26]); box(g, 73, 25, 10, 4, 1, "#E0A94A"); },
  (g) => { g.fillStyle = sheen(g, 0, 0, 0, 110, "#2F7CC4", "#8CC4F2", "#E4F3FF"); g.fillRect(-60, -60, 280, 240); for (const [x, y, r] of [[30, 22, 8], [40, 19, 11], [52, 23, 8], [118, 15, 7], [127, 13, 9], [137, 16, 6]]) dot(g, x, y, r, "rgba(255,255,255,.9)"); box(g, -60, 100, 280, 80, 0, "#6FA76A"); poly(g, "#E6D9BE", [68, 100], [92, 100], [124, 180], [36, 180]);
    box(g, 24, 38, 112, 64, 2, "#FFFFFF"); box(g, 20, 33, 120, 7, 2, "#1C4A78"); for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) if (!(j === 2 && i === 3)) box(g, 31 + i * 14.6, 46 + j * 18, 9.5, 12, 1.5, sheen(g, 31 + i * 14, 46, 40 + i * 14, 58 + j * 18, "#BFE3FF", "#3E86C8")); box(g, 73, 80, 14, 22, 7, "#C9952F"); for (const x of [10, 150]) { box(g, x - 1.5, 88, 3, 14, 1, "#6B4A2E"); dot(g, x, 82, 11, "#3E8F55"); dot(g, x + 5, 76, 7, "#56AD6B"); } },
  (g) => { g.fillStyle = "#E9DDC7"; g.fillRect(-60, -60, 280, 240); poly(g, "#D8C7A8", [-60, -60], [44, 14], [44, 78], [-60, 170]); poly(g, "#B78B5E", [44, 78], [130, 78], [220, 180], [-60, 180]); for (let i = 0; i < 8; i++) line(g, "rgba(90,58,30,.28)", 1, [44 + i * 12.3, 78], [-30 + i * 34, 130]); for (const y of [86, 97, 113]) line(g, "rgba(90,58,30,.24)", 1, [-60, y], [220, y]);
    box(g, 58, 22, 40, 34, 1, sheen(g, 58, 22, 98, 56, "#FFFFFF", "#9FD0F4")); line(g, "#FFFFFF", 2.5, [78, 22], [78, 56]); line(g, "#FFFFFF", 2.5, [58, 39], [98, 39]); poly(g, "rgba(255,244,205,.55)", [60, 80], [92, 80], [128, 112], [66, 112]); line(g, "#C9952F", 2.6, [112, 24], [104, 94]); line(g, "#C9952F", 2.6, [124, 24], [132, 94]); for (let i = 0; i < 5; i++) line(g, "#C9952F", 2, [111 - i * 1.5, 36 + i * 12], [125 + i * 1.5, 36 + i * 12]); box(g, 28, 92, 15, 14, 2, "#2F7CC4"); box(g, 28, 91, 15, 4, 2, "#F4F8FC"); },
  (g) => { g.fillStyle = sheen(g, 0, 0, 0, 70, "#5E9FD6", "#D5EAFA"); g.fillRect(-60, -60, 280, 240); poly(g, "#A5714A", [-60, 60], [220, 52], [220, 180], [-60, 180]); poly(g, "#7C5033", [8, 80], [112, 74], [132, 180], [-22, 180]); for (let i = 0; i < 8; i++) line(g, "#D9DEE6", 1.3, [14 + i * 13.2, 81], [-12 + i * 19, 130]); for (const y of [88, 98, 110]) line(g, "#D9DEE6", 1.3, [4 - (y - 80) * .4, y], [116 + (y - 80) * .3, y - 5]);
    box(g, 104, 40, 30, 17, 3, "#F2B632"); box(g, 108, 28, 15, 14, 2, "#F2B632"); box(g, 110, 30, 9, 8, 1, "#BFE3FF"); box(g, 100, 56, 38, 9, 4.5, "#28303D"); line(g, "#F2B632", 5, [106, 42], [86, 22], [68, 46]); poly(g, "#28303D", [62, 44], [74, 47], [70, 58], [60, 54]); },
];
export function photo(g, i, x, y, w, h, r = 10) { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); const s = Math.max(w / 160, h / 120); g.translate(x + w / 2 - 80 * s, y + h / 2 - 60 * s); g.scale(s, s); PHOTO[i % 4](g); g.restore(); }

// The six looks, as small portals: ground, card, line, header, writing and the colours of the budget's five steps.
const BASE = ["#E0A94A", "#4A9BE0", "#22C4A8", "#3CC8F5", "#8B7FD9"];
const PAL = {
  "original-light": ["#F4F7FB", "#FFFFFF", "#D9E5F2", ["#14395C", "#2C7BC4"], "#9DB2C8", "#C9952F", BASE, "#BBD9F7"], "original-dark": ["#0A1526", "#152841", "#2A4364", ["#1B4E7E", "#0F2C4B"], "#6F8CAB", "#E0A94A", BASE, "#2F7CC9"],
  signal: ["#081433", "#152A57", "#2C4C8C", ["#1D3A78", "#0E1D43"], "#86A3D8", "#FFCB6B", ["#FFCB6B", "#6DB3FF", "#45E39A", "#4FE6EE", "#B896FF"], "#FFA94D"], meridian: ["#EAF8FA", "#FFFFFF", "#BFE4EA", ["#0A4654", "#0E8597"], "#8FBAC4", "#EDB23C", ["#EDB23C", "#1960BE", "#1C8551", "#0C9ABB", "#7450DC"], "#5CCFE0"],
  nero: ["#08120D", "#182A21", "#33483B", ["#1A3428", "#0C1A14"], "#8C9A8E", "#E3C07E", ["#D9B26C", "#83ABF2", "#52CB8C", "#6CDDEE", "#CF92DE"], "#4F8E6C"], hashiya: ["#F6EEDD", "#FFFBF2", "#E3CD98", ["#1E2C86", "#2F40A8"], "#A9A08F", "#C99A2E", ["#C99A2E", "#2E3FAE", "#2B7550", "#2C97A0", "#8E3F80"], "#E9C15C"],
};
export const looks = () => [["original-light", "Original light"], ["original-dark", "Original dark"], ...themeList().map((t) => [t.key, t.name])].filter(([k]) => PAL[k]).map(([key, name]) => ({ key, name, wash: PAL[key][7], page: PAL[key][0] }));
const VIEW = { // how each look shows the budget, in a field 210 x 190
  funnel: (g, c) => c.forEach((v, i) => { const a = 100 - i * 17, b = 100 - (i + 1) * 17; poly(g, sheen(g, 105 - a, 0, 105 + a, 0, v, "#FFFFFF", v), [105 - a, i * 37], [105 + a, i * 37], [105 + b, i * 37 + 31], [105 - b, i * 37 + 31]); }),
  river: (g, c) => { for (const [x, y, r, v] of [[30, 26, 15, c[0]], [184, 40, 11, "#FF9A5C"], [168, 128, 17, c[0]], [22, 122, 10, "#FF9A5C"]]) dot(g, x, y, r, `${v}55`); c.forEach((v, i) => { g.strokeStyle = v; g.lineWidth = 25 - i * 3.6; g.lineCap = "round"; g.beginPath(); g.moveTo(26 + i * 34, -8); g.bezierCurveTo(34 + i * 30, 70, 150 - i * 14, 84, 92 + i * 11, 206); g.stroke(); }); },
  tanks: (g, c) => c.forEach((v, i) => { const x = 3 + i * 42, top = 14 + i * 27; box(g, x, 0, 36, 188, 12, "rgba(12,120,140,.13)"); g.save(); g.beginPath(); g.roundRect(x, 0, 36, 188, 12); g.clip(); g.fillStyle = v; g.beginPath(); g.moveTo(x, top); g.quadraticCurveTo(x + 9, top - 7, x + 18, top); g.quadraticCurveTo(x + 27, top + 7, x + 36, top); g.lineTo(x + 36, 190); g.lineTo(x, 190); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x + 5, 0, 5, 188); g.restore(); }),
  dial: (g, c) => { for (let i = 0; i < 48; i++) { const a = i * TAU / 48; line(g, "#C9A764", i % 4 ? 1 : 2.4, [105 + Math.cos(a) * 92, 95 + Math.sin(a) * 92], [105 + Math.cos(a) * 85, 95 + Math.sin(a) * 85]); } c.forEach((v, i) => { g.strokeStyle = v; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.arc(105, 95, 74 - i * 13, -TAU / 4, TAU * (.62 - i * .1)); g.stroke(); }); line(g, "#F0D9A6", 3.5, [105, 95], [150, 40]); dot(g, 105, 95, 6, "#F0D9A6"); },
  projects: (g, c) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = 18 + i * 35, y = 14 + j * 33, v = c[Math.floor(hash(i * 3.1 + j * 7.7) * 5)]; poly(g, v, [x, y - 15], [x + 15, y], [x, y + 15], [x - 15, y]); poly(g, "rgba(255,255,255,.28)", [x, y - 15], [x, y], [x - 15, y]); dot(g, x, y, 2.6, "#FFF6DF"); } },
};
// the header of a page in the present look
export const hero = (k) => PAL[k.key === "dark" || k.key === "light" ? `original-${k.key}` : k.key][3];
const VIEW_OF = { signal: "river", meridian: "tanks", nero: "dial", hashiya: "projects" };
export function portal(g, w, h, key) {
  const [page, card, rule, hero, soft, gold, cols] = PAL[key], s = w / 250; g.save(); g.scale(s, s); const H = h / s; box(g, 0, 0, 250, H, 22, page); g.save(); g.beginPath(); g.roundRect(0, 0, 250, H, 22); g.clip();
  g.fillStyle = sheen(g, 0, 0, 250, 130, ...hero); g.fillRect(0, 0, 250, 132); for (const r of [44, 58, 74]) { g.strokeStyle = `${gold}66`; g.lineWidth = 1.5; g.beginPath(); g.arc(196, 132, r, Math.PI, TAU); g.stroke(); } box(g, 20, 22, 74, 9, 4.5, "rgba(255,255,255,.55)"); box(g, 20, 46, 132, 22, 7, "#FFFFFF"); box(g, 20, 80, 92, 9, 4.5, gold); box(g, 20, 100, 60, 8, 4, "rgba(255,255,255,.4)");
  box(g, 12, 146, 226, 226, 14, card); g.save(); g.translate(20, 164); VIEW[VIEW_OF[key] || "funnel"](g, cols); g.restore(); g.strokeStyle = rule; g.lineWidth = 1.5; g.beginPath(); g.roundRect(12, 146, 226, 226, 14); g.stroke();
  for (let i = 0; i < 2; i++) { box(g, 12 + i * 117, 384, 109, 62, 12, card); box(g, 24 + i * 117, 398, 40, 7, 3.5, soft); box(g, 24 + i * 117, 414, 70, 14, 5, cols[i + 1]); } g.restore(); g.restore();
}
// a small white page with a heading, in the look's writing colour
export function leaf(g, w, h, k, title, rows = 5) { say(g, title, w * .09, h * .10, h * .060, k.hex.sheetInk, { font: k.display, weight: 650, max: w * .82 }); box(g, w * .09, h * .155, w * .22, h * .010, 2, k.hex.gold); lines(g, w * .09, h * .22, w * .82, rows, h * .020, `${k.hex.sheetInk}40`, 2.4); }
