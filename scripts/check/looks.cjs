// The six tall pictures of the Simulation's scene "Six looks": a detail of the dashboard in each look, from the invented data, drawn at three times its size.
// Run it again when a look or its budget picture changes:
//   node scripts/check/looks.cjs <built dir> <base> [out dir: public/themes/looks/tall] [--only=signal,nero]
const fs = require("node:fs"), path = require("node:path"), K = require("./kit.cjs");
const W = 440, H = 1320, SCALE = 3, QUALITY = 0.9;
// at: what the crop is measured from · x, y: its upper left corner from there · w: its width in the page's pixels (it is three times as high) · hide: what would only be noise here.
const LOOKS = {
  "original-light": { at: "[data-funnel]", x: 344, y: 112, w: 205, hide: "[data-chip],[data-funnel] [data-at] *" },
  "original-dark": { phone: true, at: "[data-funnel]", x: -3, y: 100, w: 104, hide: "[data-chip],[data-funnel] [data-at] *" },
  signal: { phone: true, at: "[data-living]", x: 78, y: 50, w: 250 },
  meridian: { at: "[data-living]", x: 38, y: 8, w: 160 },
  nero: { at: "[data-living]", x: 438, y: -10, w: 186 },
  hashiya: { phone: true, at: "[data-living]", x: 116, y: 530, w: 108, hide: ".c-projects-l" },
};

/** Runs in the page: hides every word and figure (they are invented; the audience has just seen the real ones), the assistant, and what else is only noise in a crop. */
function tidy([hide, words]) {
  const s = document.createElement("style"); s.textContent = `${hide || "#none"},[data-assistant],[data-tour="assistant"]{visibility:hidden!important}`; document.head.appendChild(s); if (words) return;
  for (const e of document.querySelectorAll("body *")) if ([...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) e.style.setProperty("visibility", "hidden", "important");
}
/** Runs in a page: the crop, made smaller and written as webp. */
async function shrink([src, w, h, q]) { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, w, h); return c.toDataURL("image/webp", q); }

(async () => {
  const [dir, base, ...rest] = process.argv.slice(2), only = rest.find((a) => a.startsWith("--only="))?.slice(7).split(","), out = path.resolve(rest.find((a) => !a.startsWith("--")) || path.join(__dirname, "../../public/themes/looks/tall")); fs.mkdirSync(out, { recursive: true });
  for (const [look, o] of Object.entries(LOOKS)) {
    if (only && !only.includes(look)) continue;
    // living-hq: the full drawing also on a computer without a graphics chip
    const page = await K.open({ dir, base, look, role: "pmo", phone: o.phone, width: o.phone ? 390 : 1366, height: o.phone ? 2200 : 1300, scale: SCALE, init: () => { try { localStorage.setItem("pmo-living-hq", "1"); } catch { /* no storage here */ } } });
    await page.waitForSelector(o.at); await page.waitForTimeout(o.wait || 9000);
    const a = await page.locator(o.at).first().boundingBox(), clip = { x: a.x + o.x, y: a.y + o.y, width: o.w, height: (o.w * H) / W };
    await page.evaluate(tidy, [o.hide, o.words]); await page.waitForTimeout(300);
    const png = await page.screenshot({ clip, animations: "allow", timeout: 90000 }), url = await page.evaluate(shrink, ["data:image/png;base64," + png.toString("base64"), W, H, QUALITY]);
    const f = path.join(out, look + ".webp"); fs.writeFileSync(f, Buffer.from(url.split(",")[1], "base64")); console.log(look, JSON.stringify(a), (fs.statSync(f).size / 1024).toFixed(0) + " KB", JSON.stringify(page.kit.errors)); await page.context().close();
  }
  await K.close();
})().catch(async (e) => { console.error(String(e.stack || e)); await K.close(); process.exit(1); });
