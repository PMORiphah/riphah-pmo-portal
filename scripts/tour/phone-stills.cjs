// node scripts/tour/phone-stills.cjs
// Draws the phone tour's scenes once, finished, in the two Original looks and saves them as src/tour/phone/stills/<scene>-<dark|light>.webp.
// They stand in where a browser cannot draw (src/tour/phone/Still.jsx). Nothing reaches the network; the scenes hold no real data.
const fs = require("fs"), http = require("http"), os = require("os"), path = require("path"), ROOT = path.join(__dirname, "../.."), OUT = path.join(ROOT, "src/tour/phone/stills");
let pw; try { pw = require("playwright"); } catch { pw = require("/opt/node22/lib/node_modules/playwright"); }
const PAGE = `
import { direct } from "${ROOT}/src/tour/phone/director.js"; import { makeLook } from "${ROOT}/src/tour/phone/look.js"; import { PICTURES } from "${ROOT}/src/tour/phone/scenes.js"; import { DK, LT } from "${ROOT}/src/theme.js";
window.draw = (name, role, dark) => { const c = document.createElement("canvas"), has = { past: true, reports: true, past_status: true, deliverables: true, allProjects: true }; const show = direct(c, makeLook(dark ? DK : LT), [PICTURES[name]], { calm: true, person: { role, has }, onLost() {} });
  show.resize(330, 420, 12); show.frame(0, 0); show.frame(0, 0); const u = c.toDataURL("image/webp", .7); show.destroy(); return u; };
window.names = Object.keys(PICTURES); window.ready = 1;`;
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stills-")); fs.writeFileSync(path.join(dir, "in.js"), PAGE);
  require(path.join(ROOT, "node_modules/esbuild")).buildSync({ entryPoints: [path.join(dir, "in.js")], bundle: true, format: "iife", outfile: path.join(dir, "page.js"), jsx: "automatic", nodePaths: [path.join(ROOT, "node_modules")], define: { "import.meta.env.BASE_URL": '"/"', "import.meta.env.PROD": "true", "import.meta.env": "{}", "import.meta.glob": "Object", "process.env.NODE_ENV": '"production"' }, logLevel: "error" });
  const srv = http.createServer((q, r) => { const f = q.url === "/" ? null : q.url === "/page.js" ? path.join(dir, "page.js") : path.join(ROOT, "public", q.url.split("?")[0]); if (!f) { r.setHeader("Content-Type", "text/html"); return r.end('<!doctype html><link rel="stylesheet" href="/sim/fonts/fonts.css"><script src="/page.js"></script>'); } fs.existsSync(f) ? fs.createReadStream(f).pipe(r) : (r.writeHead(404), r.end()); });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const b = await pw.chromium.launch(), p = await b.newPage({ deviceScaleFactor: 2 }); p.on("console", (m) => { if (/tour stage/.test(m.text())) console.log(m.text()); });
  await p.addInitScript(() => { localStorage.setItem("pmo-living-hq", "1"); const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, o) { return get.call(this, kind, /webgl/.test(kind) ? { ...o, preserveDrawingBuffer: true } : o); }; });
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction("window.ready"); await p.evaluate(() => Promise.all(["600 30px Inter", "700 30px Inter", "600 30px Fraunces", "600 30px 'DM Serif Display'"].map((f) => document.fonts.load(f))));
  fs.mkdirSync(OUT, { recursive: true }); let bytes = 0;
  for (const name of [...(await p.evaluate("window.names")), "project-manager"]) for (const dark of [true, false]) { const mgr = name === "project-manager" || name === "account", url = await p.evaluate(([n, r, d]) => window.draw(n, r, d), [name === "project-manager" ? "project" : name, mgr ? "project_manager" : "guest", dark]), data = Buffer.from(url.split(",")[1], "base64"); bytes += data.length; fs.writeFileSync(path.join(OUT, `${name}-${dark ? "dark" : "light"}.webp`), data); }
  console.log(fs.readdirSync(OUT).length, "pictures,", Math.round(bytes / 1024), "KB"); await b.close(); srv.close(); fs.rmSync(dir, { recursive: true });
})().catch((e) => { console.error(e); process.exit(1); });
