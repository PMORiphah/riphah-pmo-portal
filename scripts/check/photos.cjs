// Drawn stand-ins for the site photos (the check data has none): real JPEG files, made once by the browser and kept in the temp folder.
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const DIR = path.join(os.tmpdir(), "pmo-check-photos-2"), KINDS = 6, PALETTES = 4;

// runs in a page: draws picture k (kind) in palette p on a 1280 × 960 canvas
function draw([k, p]) {
  const W = 1280, H = 960, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  let s = k * 97 + p * 31 + 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, rnd = (a, b) => a + R() * (b - a);
  const lin = (x0, y0, x1, y1, ...st) => { const l = g.createLinearGradient(x0, y0, x1, y1); st.forEach((v, i) => l.addColorStop(i / (st.length - 1), v)); return l; };
  const box = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  const SKY = [["#2f6fb5", "#8fc1e8", "#f3e6cf"], ["#1d3a66", "#c5718a", "#f6b25c"], ["#6f8fae", "#b9cbd9", "#e9edf0"], ["#0f2747", "#28548a", "#6f9cc4"]][p];
  const WALL = ["#c9bfae", "#b98b6a", "#a9b1b8", "#8fa0b4"][p], WARM = ["#ffd796", "#ffc36b", "#fff1cf", "#ffcf7d"][p];
  const person = (x, y, h, vest) => { g.fillStyle = "#1d2733"; g.fillRect(x - h * .09, y - h * .48, h * .18, h * .48); g.fillStyle = vest; g.fillRect(x - h * .13, y - h * .8, h * .26, h * .36); g.fillStyle = "#c79a73"; g.beginPath(); g.arc(x, y - h * .87, h * .075, 0, 7); g.fill(); g.fillStyle = "#f4c430"; g.beginPath(); g.arc(x, y - h * .9, h * .09, Math.PI, 0); g.fill(); };
  const sky = () => { box(0, 0, W, H, lin(0, 0, 0, H * .75, ...SKY)); g.fillStyle = "rgba(255,255,255,.18)"; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(rnd(0, W), rnd(60, 300), rnd(80, 240), rnd(10, 30), 0, 0, 7); g.fill(); } };
  const ground = (y, a, b) => box(0, y, W, H - y, lin(0, y, 0, H, a, b));
  if (k === 0) { sky(); ground(730, "#8d7a62", "#4b3f33");                                     // a frame going up, crane and scaffold
    const x0 = 300, w = 620, fl = 5; for (let f = 0; f < fl; f++) { const y = 730 - (f + 1) * 104; box(x0, y, w, 20, "#9a948b"); for (let i = 0; i <= 6; i++) box(x0 + i * (w - 22) / 6, y + 20, 22, 84, i % 2 ? "#7d776f" : "#8b857c"); if (f < 3) box(x0 + 22, y + 20, w * [.62, .4, .2][f], 84, WALL); }
    g.strokeStyle = "#c9a13b"; g.lineWidth = 5; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(x0 - 70 + i * 26, 730); g.lineTo(x0 - 70 + i * 26, 230); g.stroke(); } for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x0 - 74, 250 + i * 84); g.lineTo(x0 + 90, 250 + i * 84); g.stroke(); }
    g.strokeStyle = "#d9a520"; g.lineWidth = 13; g.beginPath(); g.moveTo(1040, 730); g.lineTo(1040, 120); g.moveTo(620, 150); g.lineTo(1190, 150); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(1040, 96); g.lineTo(640, 150); g.moveTo(1040, 96); g.lineTo(1180, 150); g.moveTo(720, 150); g.lineTo(720, 300); g.stroke(); box(690, 300, 60, 34, "#6d5f50");
    person(210, 850, 150, "#ff7a1a"); person(980, 830, 130, "#d7f03c"); person(1050, 838, 136, "#ff7a1a"); }
  if (k === 1) { box(0, 0, W, H, lin(0, 0, 0, H, "#dfe6ea", "#b9c4cb")); const vx = 640, vy = 400;    // a corridor being finished
    const quad = (pts, f) => { g.fillStyle = f; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
    quad([[0, 0], [W, 0], [780, 270], [500, 270]], "#eef2f4"); quad([[0, H], [W, H], [780, 540], [500, 540]], lin(0, 540, 0, H, "#93a2ac", "#5e6c76")); quad([[0, 0], [500, 270], [500, 540], [0, H]], lin(0, 0, 500, 0, WALL, "#dcd6cb")); quad([[W, 0], [780, 270], [780, 540], [W, H]], lin(780, 0, W, 0, "#d7d2c8", WALL)); box(500, 270, 280, 270, lin(0, 270, 0, 540, WARM, "#ffffff"));
    for (let i = 0; i < 5; i++) { const t = i / 5, a = 1 - t; quad([[vx - 90 * a - 8, vy - 400 * a - 10], [vx + 90 * a + 8, vy - 400 * a - 10], [vx + 70 * a, vy - 340 * a], [vx - 70 * a, vy - 340 * a]], "rgba(255,255,255,.95)"); }
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) { const t = .25 + i * .24, x = vx + side * 640 * (1 - t) - side * 20, h = 620 * (1 - t); g.fillStyle = ["#2f6f9f", "#8a5a34", "#3b7f73", "#37506e"][p]; g.beginPath(); g.moveTo(x, vy + h * .72); g.lineTo(x, vy - h * .28); g.lineTo(x - side * 70 * (1 - t), vy - h * .25); g.lineTo(x - side * 70 * (1 - t), vy + h * .64); g.fill(); }
    person(560, 620, 190, "#ff7a1a"); person(735, 590, 150, "#d7f03c"); box(300, 690, 130, 20, "#c9a13b"); box(310, 710, 12, 150, "#8a6f2a"); box(410, 710, 12, 150, "#8a6f2a"); }
  if (k === 2) { box(0, 0, W, H, lin(0, 0, 0, 620, "#f3f6f8", "#cfd9df")); box(0, 620, W, 340, lin(0, 620, 0, H, "#8d9ba5", "#66747e"));    // a laboratory with benches
    for (let i = 0; i < 4; i++) { box(90 + i * 290, 90, 210, 230, lin(0, 90, 0, 320, SKY[0], SKY[1])); g.strokeStyle = "#ffffff"; g.lineWidth = 9; g.strokeRect(90 + i * 290, 90, 210, 230); g.beginPath(); g.moveTo(195 + i * 290, 90); g.lineTo(195 + i * 290, 320); g.stroke(); }
    for (let r = 0; r < 3; r++) { const y = 470 + r * 150, m = 70 - r * 60; box(m, y, W - 2 * m, 26, "#e9eef1"); box(m + 10, y + 26, W - 2 * m - 20, 96, ["#2f6f9f", "#9a5b3c", "#3f8579", "#3a5578"][p]); for (let i = 0; i < 7; i++) { const x = m + 60 + i * ((W - 2 * m - 120) / 6.4), h = 50 + r * 14; if (i % 3 === 0) { box(x, y - h, 74 + r * 8, h - 8, "#26323d"); box(x + 6, y - h + 6, 62 + r * 8, h - 20, lin(x, 0, x + 70, 0, "#61c3ef", "#2b77b8")); } else if (i % 3 === 1) { g.strokeStyle = "#3b4650"; g.lineWidth = 9 + r * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y - h * 1.1); g.lineTo(x + 34, y - h * .5); g.stroke(); box(x - 16, y - 8, 60, 8, "#26323d"); } else { for (let j = 0; j < 3; j++) box(x + j * 18, y - 30 - r * 6, 12, 30 + r * 6, ["#e8a33b", "#5cc0a0", "#d06a6a"][j]); } } } }
  if (k === 3) { box(0, 0, W, H, lin(0, 0, W, H, "#0c1622", "#1a2d44"));                              // the server room
    for (let i = 0; i < 6; i++) { const d = Math.abs(i - 2.5), x = 40 + i * 205, top = 90 + d * 26, h = 720 - d * 40; box(x, top, 190, h, lin(x, 0, x + 190, 0, "#101b28", "#23364d", "#0d1722")); for (let r = 0; r < 17; r++) { const y = top + 18 + r * (h - 30) / 17; box(x + 14, y, 162, (h - 30) / 17 - 7, "#0b131c"); for (let j = 0; j < 9; j++) if (R() < .62) box(x + 24 + j * 16, y + 9, 8, 5, R() < .75 ? ["#36e2b4", "#4fc3ff", "#ffc04d", "#7fd0ff"][p] : "#ff6b6b"); } }
    ground(850, "#1c2f45", "#0a121b"); g.fillStyle = "rgba(90,190,255,.10)"; g.beginPath(); g.moveTo(200, H); g.lineTo(W - 200, H); g.lineTo(840, 850); g.lineTo(440, 850); g.fill(); person(1130, 930, 300, "#3f79c9"); }
  if (k === 4) { sky(); ground(690, "#7f9a63", "#3f5636");                                            // the finished building
    box(150, 250, 980, 450, lin(0, 250, 0, 700, WALL, "#8a8074")); box(150, 226, 980, 30, "#efe9de"); box(540, 190, 200, 510, "#efe9de");
    for (let f = 0; f < 4; f++) for (let i = 0; i < 10; i++) { if (i > 3 && i < 6) continue; const x = 184 + i * 94, y = 286 + f * 100; box(x, y, 60, 66, R() < .4 ? WARM : lin(x, y, x + 60, y + 66, "#4d7fa8", "#b8d7ea")); box(x, y + 31, 60, 4, "#efe9de"); }
    for (let i = 0; i < 3; i++) { g.fillStyle = "#6d7f95"; g.beginPath(); g.moveTo(562 + i * 58, 700); g.lineTo(562 + i * 58, 520); g.arc(584 + i * 58, 520, 22, Math.PI, 0); g.lineTo(606 + i * 58, 700); g.fill(); } g.fillStyle = "#d8cfc0"; g.beginPath(); g.moveTo(560, 700); g.lineTo(720, 700); g.lineTo(980, H); g.lineTo(300, H); g.fill();
    for (const [x, r] of [[80, 92], [1190, 104], [250, 58], [1040, 60]]) { box(x - 9, 640, 18, 90, "#5b4632"); g.fillStyle = lin(x, 540, x, 700, "#5f9a4c", "#2f5a2e"); g.beginPath(); g.arc(x, 620, r, 0, 7); g.fill(); } person(610, 880, 170, "#3f79c9"); person(690, 870, 160, "#c94f6d"); }
  if (k === 5) { box(0, 0, W, H, lin(0, 0, W, 0, "#d9dfe3", "#f4f1ea", "#cfd6db")); ground(700, "#a58e70", "#6b5841");         // a hall fitted with chairs and a screen
    box(330, 110, 620, 330, "#17222e"); box(346, 126, 588, 298, lin(346, 126, 934, 424, "#1d5fa8", "#5fc1e8")); g.fillStyle = "rgba(255,255,255,.9)"; for (let i = 0; i < 5; i++) g.fillRect(400 + i * 96, 380 - [70, 120, 96, 170, 210][i], 54, [70, 120, 96, 170, 210][i]);
    for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(255,240,205,.55)"; g.beginPath(); g.moveTo(110 + i * 212, 0); g.lineTo(40 + i * 212, 260); g.lineTo(180 + i * 212, 260); g.fill(); }
    for (let r = 0; r < 4; r++) { const n = 9 - r, h = 92 + r * 34, y = 620 + r * 98; for (let i = 0; i < n; i++) { const x = 60 + (i + .5) * (W - 120) / n; g.fillStyle = ["#1f5f94", "#a4553c", "#2f7d6d", "#3b4d78"][p]; g.beginPath(); g.roundRect(x - h * .42, y - h * .7, h * .84, h * .8, 14); g.fill(); g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(x - h * .34, y - h * .6, h * .68, 8); } } }
  const v = g.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 860); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.34)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  const n = g.getImageData(0, 0, W, H), d = n.data; for (let i = 0; i < d.length; i += 4) { const e = (R() - .5) * 14; d[i] += e; d[i + 1] += e; d[i + 2] += e; } g.putImageData(n, 0, 0);
  return c.toDataURL("image/jpeg", 0.82).split(",")[1];
}

let ready = null;
/** Makes the pictures if this machine has none yet. */
const make = (browser) => (ready ||= (async () => {
  if (fs.existsSync(path.join(DIR, `${KINDS * PALETTES - 1}.jpg`))) return;
  fs.mkdirSync(DIR, { recursive: true }); const page = await browser.newPage(); await page.goto("about:blank");
  for (let i = 0; i < KINDS * PALETTES; i++) fs.writeFileSync(path.join(DIR, `${i}.jpg`), Buffer.from(await page.evaluate(draw, [i % KINDS, Math.floor(i / KINDS)]), "base64"));
  await page.close();
})());
/** The picture for a stored file's address: the same one every time. */
const photo = (url) => { const u = url.split("?")[0]; return fs.readFileSync(path.join(DIR, `${[...u].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7) % (KINDS * PALETTES)}.jpg`)); };
module.exports = { make, photo };
