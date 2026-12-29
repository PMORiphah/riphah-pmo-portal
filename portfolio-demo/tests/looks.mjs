// The pictures of the demo, taken from the built page itself:   tests/slot.sh node tests/looks.mjs   then build again
//   looks/<look>.webp   640×400, six of them: the picker, the start screen, "Make it yours" (20 to 35 KB each)
//   cover.jpg           1200×630: what LinkedIn, WhatsApp, Slack and Upwork messages show for the link
// Options: --only signal,nero | cover     --file dist/index.html     --keep <folder> (the large originals too)
// The page is taken as it stands in dist: new pictures reach it with the next build. Nothing but Chromium is needed.
import { chromium } from "./pw.mjs"; import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs"; import http from "node:http";
const HERE = new URL("../", import.meta.url).pathname, arg = (n) => { const i = process.argv.indexOf("--" + n); return i < 0 ? null : process.argv[i + 1]; };
const { LOOKS } = await import("../src/start/looks.js");
const only = arg("only")?.split(","), keep = arg("keep"), want = (x) => !only || only.includes(x), html = readFileSync(arg("file") || HERE + "dist/index.html");
if (keep) mkdirSync(keep, { recursive: true });
const srv = http.createServer((q, r) => { const page = /^\/(\?|$)/.test(q.url); r.writeHead(page ? 200 : 404, { "content-type": "text/html" }); r.end(page ? html : ""); }); await new Promise((ok) => srv.listen(0, ok));
const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ── a large picture made small by the browser itself, with the highest quality that stays under the size asked for ──
const lab = await (await b.newContext()).newPage(); await lab.goto("about:blank");
const shrink = (png, w, h, type, most) => lab.evaluate(async ([src, w, h, type, most]) => {
  let im = await createImageBitmap(await (await fetch(src)).blob());
  while (im.width > w * 2) im = await createImageBitmap(im, { resizeWidth: Math.round(im.width / 2), resizeHeight: Math.round(im.height / 2), resizeQuality: "high" });
  const c = new OffscreenCanvas(w, h), g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, w, h);
  let out; for (let q = 0.94; q > 0.4; q -= 0.03) { out = await c.convertToBlob({ type, quality: q }); if (out.size <= most) break; }
  const a = new Uint8Array(await out.arrayBuffer()); let s = ""; for (const x of a) s += String.fromCharCode(x); return btoa(s);
}, ["data:image/png;base64," + png.toString("base64"), w, h, type, most]).then((s) => Buffer.from(s, "base64"));

// ── the six looks: the dashboard with its side menu, its heading and this year's budget ──
const HIDE = `.dm-bar,[data-ai-today],#pmo-assistant,[data-assistant-launcher]{display:none!important} #root{margin-top:0!important} :root{--demo-bar:0px!important}`;
for (const [id, L] of Object.entries(LOOKS)) {
  if (!want(id)) continue;
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(([theme, mode]) => { try { sessionStorage.setItem("cpp-demo-notice", "off"); theme && localStorage.setItem("pmo-theme", theme); !theme && mode === "light" && localStorage.setItem("pmo-mode", "light"); } catch { /* a frame of its own */ } }, [L.theme, L.mode]);
  const p = await ctx.newPage(); await p.goto(base + "?role=pmo");
  await p.waitForFunction(() => window.__DEMO__?.nav && document.documentElement.dataset.front === "in", null, { timeout: 60000 });
  await p.addStyleTag({ content: HIDE }); await wait(1500);
  // what lies between the heading and the budget steps aside, so that both are in the picture; the assistant too
  await p.evaluate(() => {
    const root = document.getElementById("root"), main = root.querySelector("[data-kpi]")?.closest(".pmo-scroll") || root;
    const row = (re) => {   // the full-width row of the page that holds these words
      let e = [...root.querySelectorAll("*")].filter((x) => !x.children.length && re.test(x.textContent.trim()) && x.getBoundingClientRect().width).pop();
      while (e && e.parentElement && e.getBoundingClientRect().width < innerWidth * 0.6) e = e.parentElement;
      while (e?.parentElement && Math.abs(e.parentElement.getBoundingClientRect().height - e.getBoundingClientRect().height) < 24) e = e.parentElement;
      return e;
    };
    for (const e of [root.querySelector("[data-ai-briefing]"), row(/^capex overview$/i)]) if (e && e.getBoundingClientRect().height < 200) e.style.setProperty("display", "none", "important");
    for (const x of document.querySelectorAll("body *")) { const s = getComputedStyle(x); if (s.position === "fixed" && x.getBoundingClientRect().left > innerWidth * 0.8 && x.getBoundingClientRect().top > innerHeight * 0.6) x.style.display = "none"; }
    main.scrollTop = 0; dispatchEvent(new Event("resize"));
  });
  await wait(+(arg("wait") || 6500));   // the budget has filled, the figures have counted up
  const png = await p.screenshot(); if (keep) writeFileSync(`${keep}/${id}.png`, png);
  const f = await shrink(png, 640, 400, "image/webp", 34 * 1024); writeFileSync(`${HERE}looks/${id}.webp`, f);
  console.log(`looks/${id}.webp  ${(f.length / 1024).toFixed(1)} KB`); await ctx.close();
}

// ── the link's picture: the start screen's headline and river, with the six looks underneath ──
if (want("cover")) {
  const ctx = await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 }), p = await ctx.newPage(); await p.goto(base + "?start&look=dark");
  await p.waitForFunction(() => document.documentElement.dataset.got === "all", null, { timeout: 60000 });
  const pics = Object.fromEntries(Object.keys(LOOKS).filter((id) => existsSync(`${HERE}looks/${id}.webp`)).map((id) => [id, "data:image/webp;base64," + readFileSync(`${HERE}looks/${id}.webp`).toString("base64")]));
  await p.addStyleTag({ content: `.f-roles,.f-head,.f-foot,.f-more,.f-load,.f-by a,.f-look .f-dot{display:none!important} .f-look span.pic{height:auto!important;aspect-ratio:8/5} .f-look img{object-position:0 0!important} .f-pick{margin-top:14px!important;padding-top:0!important} .f-say{zoom:1.3;margin-top:14px!important} .f-top{zoom:1.1}` });
  await p.evaluate((pics) => { for (const i of document.querySelectorAll("img[data-look-img]")) if (pics[i.dataset.lookImg]) { i.src = pics[i.dataset.lookImg]; i.classList.add("in"); } for (const x of document.querySelectorAll("[data-pick]")) x.setAttribute("aria-checked", "false"); dispatchEvent(new Event("resize")); }, pics);
  await wait(6000);
  const png = await p.screenshot(); if (keep) writeFileSync(`${keep}/cover.png`, png);
  const f = await shrink(png, 1200, 630, "image/jpeg", 240 * 1024); writeFileSync(HERE + "cover.jpg", f);
  console.log(`cover.jpg  ${(f.length / 1024).toFixed(1)} KB`); await ctx.close();
}
await b.close(); srv.close();
