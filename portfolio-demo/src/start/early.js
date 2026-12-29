// The page's first real script: it runs while the portal is still on its way. It checks where the page runs, starts the
// anonymous statistics, brings the start screen to life, follows the download, and opens the portal when it is asked to.
//
// window.__FRONT__ is what the rest of the page talks to:
//   part(n)       a piece of the page has arrived (small scripts between the pieces; n = share of the whole, 0..1)
//   pack()        a parcel of files (pictures and fonts of the looks) has arrived
//   file(path)    one of those files as an address; files(folder): all of a folder { path: address }
//   done()        everything is here: the portal's program can run
//   choice        promise of { role, look, mode, fresh }: the program's first line waits for it (gate.js)
//   face(look)    puts a look's headline type on the page
//   leave(to)     covers the page before it goes ("open": the portal comes back; "start": the start screen)
//   analytics     the one running copy of demoAnalytics.js (the program uses it too)
import { lockReason, showLock } from "../demoLock.js";
import * as analytics from "../demoAnalytics.js";
import { LOOKS, LOOK_IDS, writeLook } from "./looks.js";
import { roleTitle } from "./texts.js";
import { ENTERED_KEY, readRole, keepRole } from "./who.js";
import { startRiver } from "./stage.js";
import { makeCover, leave, restMouse } from "./cover.js";
import { ORG_KEY, fromLink } from "./link.js";

const html = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const safe = (f, d = null) => { try { return f(); } catch { return d; } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const { track, setContext, startAnalytics } = analytics;

function start() {
  const front = $("#front"), files = {}, made = {};
  const fresh = html.dataset.front !== "open", calm = matchMedia("(prefers-reduced-motion: reduce)");
  let role = readRole() || "pmo", look = LOOKS[html.dataset.look] ? html.dataset.look : "original-dark";
  let ready, choose; const all = new Promise((r) => { ready = r; }), choice = new Promise((r) => { choose = r; });
  const cover = makeCover();

  // The Original can turn light or dark while the portal is open (rules/looks.mjs): what stands around it follows.
  window.__DEMO_MODE__ = (m) => { if (!LOOKS[html.dataset.look].theme) html.dataset.look = m === "light" ? "original-light" : "original-dark"; };
  keepChange();

  setContext({ role: fresh ? null : role });
  startAnalytics();
  const prepared = fromLink();
  if (prepared) track("feature_used", { feature: "prepared_link" });

  // ── what has arrived ──
  const born = performance.now();
  let got = 0;
  const part = (n) => {
    got = n; html.style.setProperty("--got", n.toFixed(3));
    const l = $(".f-load"); l?.setAttribute("aria-valuenow", Math.round(n * 100));
    // a page that comes from this device's own memory needs no loading line
    if (performance.now() - born > 350 && n < 1) html.dataset.slow = "";
    const s = $(".f-start.wait small"); if (s) s.textContent = `${Math.round(n * 100)}% has arrived`;
  };
  const address = (path) => {
    if (made[path]) return made[path];
    const uri = files[path];
    if (!uri) return "data:,";
    // Fonts stay data: (the page's own rules allow fonts only from there); pictures become blob: addresses.
    if (/\.woff2$/.test(path)) return (made[path] = uri);
    const [head, b64] = uri.split(","), bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    files[path] = null;
    return (made[path] = URL.createObjectURL(new Blob([bytes], { type: head.slice(5).replace(/;.*$/, "") })));
  };
  const pack = () => {
    for (const s of $$("script[data-pack]")) { Object.assign(files, safe(() => JSON.parse(s.textContent), {})); s.remove(); }
    if (fresh) for (const i of $$("img[data-look-img]", front)) {
      const p = `themes/looks/${i.dataset.lookImg}.webp`;
      if (!i.src && files[p]) { i.onload = () => i.classList.add("in"); i.src = address(p); }
    }
    face(look);
  };
  // each look has its own headline type; it is put on the page once its file is here
  const faces = new Set();
  function face(id) {
    const f = LOOKS[id].face; if (!f.file || faces.has(id) || !files[f.file]) return;
    faces.add(id);
    const ff = new FontFace(f.family, `url(${files[f.file]})`, { weight: "100 900", display: "swap" }); document.fonts.add(ff); ff.load().catch(() => {});
  }

  // ── the portal's program: its pieces joined and run once; its first line waits for the visitor's choice ──
  let ran = false;
  const run = () => {
    if (ran) return; ran = true;
    const s = document.createElement("script"); s.type = "module";
    s.textContent = $$("script[data-p]").map((x) => { const t = x.textContent; x.remove(); return t; }).join("");
    document.body.appendChild(s);
  };
  const done = () => {
    part(1); html.dataset.got = "all"; delete html.dataset.slow; ready();
    if (!fresh) return run();
    // while the visitor is still looking, so that the portal opens at once afterwards; never in the middle of a movement
    const idle = self.requestIdleCallback || ((f) => setTimeout(f, 200));
    setTimeout(() => idle(() => idle(run, { timeout: 2500 }), { timeout: 2500 }), 900);
  };

  // all files under one folder, by the rest of their name (the documents and photos)
  const under = (dir) => Object.fromEntries(Object.keys({ ...files, ...made }).filter((k) => k.startsWith(dir)).map((k) => [k, address(k)]));
  window.__FRONT__ = { part, pack, file: address, files: under, done, choice, leave, analytics, run, face };

  if (!fresh) { front.remove(); choose({ role, look, mode: "explore", fresh: false }); cover.wait(); return; }

  // ── the start screen ──
  // A visitor who has put their own name on the portal ("Make it yours", or a link prepared for them) is greeted by it.
  const org = safe(() => String(JSON.parse(localStorage.getItem(ORG_KEY) || "{}").name || "").trim());
  if (org) { const b = $(".f-brand b", front), s = $(".f-brand small", front); b.textContent = org; s.textContent = prepared ? "Capital Projects Portal, prepared for you" : "Capital Projects Portal, interactive demo"; }
  const river = startRiver($(".f-river"), { look, role });
  const radios = (sel, value) => { for (const b of $$(sel, front)) { const on = value(b); b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; } };
  const setRole = (id) => { role = id; front.dataset.role = id; radios(".dm-role", (b) => b.dataset.role === id); $("[data-as]", front).textContent = roleTitle(id); river.role(id); };
  const wear = (id) => {
    look = id; html.dataset.look = id; face(id); radios("[data-pick]", (b) => b.dataset.pick === id); river.look(id);
    $('meta[name="theme-color"]')?.setAttribute("content", LOOKS[id].v.bg);
  };
  // a new look spreads from the card that was chosen
  let turning = null;
  const setLook = (id, el) => {
    if (id === look) return;
    writeLook(id); track("look_chosen", { look: id, where: "start" });
    if (!document.startViewTransition || calm.matches || document.visibilityState !== "visible") return wear(id);
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + Math.min(r.height, 90) / 2;
    html.style.setProperty("--vx", `${x}px`); html.style.setProperty("--vy", `${y}px`);
    html.style.setProperty("--vr", `${Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)))}px`);
    html.dataset.vt = "look"; turning?.skipTransition?.();
    const t = turning = document.startViewTransition(() => wear(id));
    t.finished.catch(() => {}).finally(() => { if (turning === t) { turning = null; delete html.dataset.vt; } });
  };
  setRole(role); radios("[data-pick]", (b) => b.dataset.pick === look);

  const arrows = (list, step) => (e) => {
    const i = list.indexOf(e.target.closest("button")), by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: step(), ArrowUp: -step() }[e.key];
    if (i < 0 || !by) return;
    e.preventDefault(); const b = list[(i + by + list.length) % list.length]; b.focus(); b.click();
  };
  const roles = $$(".dm-role", front), looks = $$("[data-pick]", front);
  $(".f-roles", front).addEventListener("keydown", arrows(roles, () => 1));
  $(".f-looks", front).addEventListener("keydown", arrows(looks, () => (innerWidth <= 760 ? 2 : 1)));
  const mouse = (f) => (e) => { if (e.pointerType === "mouse" && !going) f(e); };
  let going = false;
  for (const b of roles) { b.addEventListener("click", () => setRole(b.dataset.role)); b.addEventListener("pointerenter", mouse(() => river.tryRole(b.dataset.role))); b.addEventListener("pointerleave", mouse(() => river.tryRole(null))); }
  for (const b of looks) { b.addEventListener("click", () => setLook(b.dataset.pick, b)); b.addEventListener("pointerenter", mouse(() => { face(b.dataset.pick); river.tryLook(b.dataset.pick); })); b.addEventListener("pointerleave", mouse(() => river.tryLook(null))); }
  for (const b of $$("[data-start]", front)) {
    b.addEventListener("click", (e) => enter(b.dataset.start, e.detail ? [e.screenX, e.screenY] : null));
    for (const [on, v] of [["pointerenter", 1], ["focus", 1], ["pointerleave", 0], ["blur", 0]]) b.addEventListener(on, () => !going && river.hot(v));
  }
  $("[data-cta]", front).addEventListener("click", () => track("cta_click", { where: "entry" }));
  const terms = $("[data-terms]", front), more = $("[data-terms-open]", front);
  more.addEventListener("click", () => { terms.hidden = !terms.hidden; more.setAttribute("aria-expanded", !terms.hidden); if (!terms.hidden) terms.scrollIntoView({ block: "nearest", behavior: calm.matches ? "auto" : "smooth" }); });

  // ── one movement: the threads draw together in the button, light opens from it, the portal is there ──
  async function enter(mode, at) {
    if (going) return; going = true; restMouse(at);
    keepRole(role); safe(() => sessionStorage.setItem(ENTERED_KEY, "explore"));   // a reload explores; the tour starts once
    writeLook(look); setContext({ role });
    track("mode_chosen", { role, mode, look });
    turning?.skipTransition?.();
    const btn = $(".f-start", front), r0 = performance.now();
    front.classList.add("go"); front.setAttribute("aria-busy", "true"); river.go();
    if (got < 1) { btn.classList.add("wait"); $("b", btn).textContent = "Opening the portal"; part(got); }
    await all;
    await wait(Math.max(0, (calm.matches ? 60 : 300) - (performance.now() - r0)));
    const b = btn.getBoundingClientRect();
    await cover.open(b.left + b.width / 2, Math.max(0, Math.min(innerHeight, b.top + b.height / 2)));
    river.end(); front.remove();
    run(); choose({ role, look, mode, fresh: true });
    cover.wait();
  }
}

// The portal's own change of look ("Applying …") reloads the page: its screen is kept as it is, and put back by boot.js.
function keepChange() {
  addEventListener("pagehide", () => {
    const a = document.getElementById("pmo-apply"); if (!a || "kept" in a.dataset) return;
    const c = a.cloneNode(true); c.className = "resumed now"; c.querySelector("canvas")?.remove();
    safe(() => sessionStorage.setItem("cpp-demo-apply", JSON.stringify({ at: performance.timeOrigin + performance.now(), html: c.outerHTML })));
  });
  const old = $("#pmo-apply[data-kept]"); if (!old) return;
  const o = new MutationObserver(() => { if ($$("#pmo-apply").length > 1) gone(); }), gone = () => { o.disconnect(); old.remove(); };
  o.observe(html, { childList: true }); setTimeout(gone, 15000);
}

const reason = lockReason();
if (reason) { showLock(reason); window.__FRONT__ = { part() {}, pack() {}, done() {}, file: () => "data:,", files: () => ({}), run() {}, choice: new Promise(() => {}), leave: async () => {}, analytics }; } else start();
