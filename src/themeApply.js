// "Applying theme" screen (2 Dec 2026, PMO: "when someone picks a theme they should see a progress type animation of
// applying theme", then "an out of this world transition effect into the new theme … Version 2.0 loading").
// Plain DOM, no React, so it can appear before the app starts and carry on across the reload that applies a theme:
// chooseTheme() opens it and saves its state in sessionStorage; themeBoot.js resumes it on the next load and closes it
// once the themed portal is on screen.
//
// The scene: a portal opens from the point that was clicked, deep space in the theme's colours with a warp-speed star
// field (one 2D canvas), a tunnel of rings, "Version 2.0" assembling letter by letter (or the theme's name for the
// earlier themes), a progress line with a comet. When the themed portal is ready the stars jump to hyperspace, a flash
// blooms and an iris opens in the middle of the screen, revealing the new look behind it.
// Everything that moves continuously is transform/opacity or the canvas; reduced motion gets a still scene and fades.
const STATE = "pmo-theme-applying";
const MAX_AGE = 20000;   // a saved state older than this is ignored (the reload never happened or took too long)

// where the last click/tap landed, so the portal can open from the chosen theme
let lastPt = null;
if (typeof window !== "undefined") {
  try { addEventListener("pointerdown", (e) => { lastPt = { x: e.clientX, y: e.clientY, t: Date.now() }; }, true); } catch {}
}

const hex = (h, d) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); return m ? parseInt(m[1], 16) : d; };
const rgb = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
const toHex = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => { const A = rgb(hex(a, 0)), B = rgb(hex(b, 0)); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const lum = (h) => {
  const ch = rgb(hex(h, 0)).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
};
// a colour bright enough to glow on deep space
const glow = (h) => { let c = h; for (let i = 0; i < 6 && lum(c) < 0.28; i++) c = mix(c, "#ffffff", 0.22); return c; };
const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const CSS = `
#pmo-apply{position:fixed;inset:0;z-index:2147483646;overflow:hidden;background:var(--ap-space);color:#fff;
  font:15px/1.5 Inter,'Segoe UI',system-ui,-apple-system,Arial,sans-serif;-webkit-font-smoothing:antialiased;
  clip-path:circle(0px at var(--ap-x) var(--ap-y));transition:clip-path .9s cubic-bezier(.7,0,.18,1)}
#pmo-apply.in{clip-path:circle(var(--ap-full) at var(--ap-x) var(--ap-y))}
#pmo-apply.now{transition:none;clip-path:none}
#pmo-apply canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#pmo-apply .ap-neb{position:absolute;border-radius:50%;pointer-events:none}
#pmo-apply .ap-n3{will-change:transform}
#pmo-apply .ap-n1{width:70vmax;height:70vmax;left:-22vmax;top:-30vmax;background:radial-gradient(circle,var(--ap-a) 0,color-mix(in srgb,var(--ap-a) 35%,transparent) 22%,transparent 62%);opacity:.26}
#pmo-apply .ap-n2{width:80vmax;height:80vmax;right:-30vmax;bottom:-38vmax;background:radial-gradient(circle,var(--ap-l) 0,color-mix(in srgb,var(--ap-l) 35%,transparent) 22%,transparent 62%);opacity:.28}
#pmo-apply .ap-n3{width:46vmax;height:46vmax;left:calc(50% - 23vmax);top:calc(50% - 23vmax);background:radial-gradient(circle,var(--ap-h) 0,transparent 62%);opacity:.55;animation:apCore 4.5s ease-in-out infinite alternate}
@keyframes apCore{from{transform:scale(.86)}to{transform:scale(1.12)}}
#pmo-apply .ap-tun{position:absolute;left:50%;top:50%;width:46vmin;height:46vmin;margin:-23vmin 0 0 -23vmin;border-radius:50%;pointer-events:none;
  border:1.5px solid var(--ap-a);opacity:0;animation:apTunnel 3.6s cubic-bezier(.55,0,.9,.4) infinite;will-change:transform,opacity}
#pmo-apply .ap-tun:nth-of-type(2n){border-color:var(--ap-l)}
@keyframes apTunnel{0%{transform:scale(.08);opacity:0}25%{opacity:.55}100%{transform:scale(2.8);opacity:0}}
#pmo-apply .ap-vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 38%,rgba(0,0,0,.55) 100%)}
#pmo-apply .ap-stage{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px 16px;text-align:center;
  transform-origin:50% 50%;will-change:transform,opacity}
#pmo-apply .ap-kick{display:inline-flex;align-items:center;gap:10px;font-size:11.5px;font-weight:650;letter-spacing:.32em;text-transform:uppercase;color:rgba(255,255,255,.82);
  padding:6px 14px 6px 12px;border-radius:999px;background:rgba(8,10,20,.55);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);
  animation:apRise .8s cubic-bezier(.2,.9,.2,1) .1s both}
#pmo-apply .ap-kick i{width:7px;height:7px;border-radius:50%;background:var(--ap-a);box-shadow:0 0 0 0 var(--ap-a);animation:apPing 1.6s ease-out infinite}
@keyframes apPing{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--ap-a) 70%,transparent)}100%{box-shadow:0 0 0 9px transparent}}
#pmo-apply .ap-titlewrap{position:relative;line-height:1;margin:4px 0 2px;perspective:700px}
#pmo-apply .ap-name,#pmo-apply .ap-ghost{font-size:var(--ap-size);font-weight:800;letter-spacing:.05em;white-space:nowrap}
#pmo-apply .ap-ghost{position:absolute;inset:0;color:transparent;text-shadow:0 0 30px var(--ap-a),0 0 60px color-mix(in srgb,var(--ap-l) 60%,transparent);opacity:0;pointer-events:none;
  animation:apGlowIn .8s ease 1.1s forwards,apBreath 2.6s ease-in-out 1.9s infinite alternate}
#pmo-apply.resumed .ap-ghost{animation:apBreath 2.6s ease-in-out infinite alternate}
@keyframes apGlowIn{to{opacity:.6}}
@keyframes apBreath{from{opacity:.35}to{opacity:.75}}
#pmo-apply .ap-name{position:relative;display:inline-block}
#pmo-apply .ap-ch{display:inline-block;color:transparent;-webkit-background-clip:text;background-clip:text;
  background-image:linear-gradient(100deg,var(--ap-a2) 0%,#fff 38%,#fff 46%,var(--ap-l2) 62%,var(--ap-a2) 100%);background-size:420% 100%;
  animation:apLetter 1s cubic-bezier(.16,1,.3,1) calc(.25s + var(--i) * 60ms) both,apShine 3.4s linear calc(var(--i) * 85ms) infinite}
#pmo-apply .ap-sp{display:inline-block;width:.32em}
@keyframes apLetter{0%{opacity:0;transform:translate3d(0,.6em,0) rotateX(-80deg) scale(1.6)}55%{opacity:1}100%{opacity:1;transform:none}}
@keyframes apShine{from{background-position:110% 0}to{background-position:-210% 0}}
#pmo-apply.resumed .ap-ch{animation:apShine 3.4s linear calc(var(--i) * 85ms) infinite}
#pmo-apply.resumed .ap-kick,#pmo-apply.resumed .ap-sub,#pmo-apply.resumed .ap-prog,#pmo-apply.resumed .ap-chips{animation:none}
#pmo-apply .ap-sub{font-size:clamp(15px,1.7vw,19px);font-weight:450;color:rgba(255,255,255,.78);letter-spacing:.01em;animation:apRise .9s cubic-bezier(.2,.9,.2,1) .7s both}
#pmo-apply .ap-sub b{font-weight:700;color:#fff;background:linear-gradient(90deg,var(--ap-a2),var(--ap-l2));-webkit-background-clip:text;background-clip:text;color:transparent}
@keyframes apRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
#pmo-apply .ap-prog{display:flex;align-items:center;gap:14px;margin-top:14px;animation:apRise .9s cubic-bezier(.2,.9,.2,1) .85s both}
#pmo-apply .ap-line{position:relative;width:min(420px,70vw);height:3px;border-radius:3px;background:rgba(255,255,255,.12)}
#pmo-apply .ap-fill{position:absolute;inset:0;border-radius:3px;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,var(--ap-a2),var(--ap-l2));box-shadow:0 0 12px var(--ap-a)}
#pmo-apply .ap-comet{position:absolute;left:0;top:50%;width:0;height:0}
#pmo-apply .ap-comet::before{content:"";position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 0 10px 3px #fff,0 0 26px 8px var(--ap-a),0 0 50px 14px var(--ap-l)}
#pmo-apply .ap-comet::after{content:"";position:absolute;right:0;top:-1.5px;width:90px;height:3px;border-radius:3px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.9))}
#pmo-apply .ap-pct{min-width:58px;text-align:left;font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:.02em}
#pmo-apply .ap-pct small{font-size:12px;font-weight:600;opacity:.65;margin-left:2px}
#pmo-apply .ap-step{min-height:22px;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.7);transition:opacity .2s ease,transform .2s ease}
#pmo-apply .ap-step.swap{opacity:0;transform:translateY(-4px)}
#pmo-apply .ap-chips{display:flex;gap:10px;margin-top:4px;animation:apRise .9s ease 1s both}
#pmo-apply .ap-chip{width:12px;height:12px;border-radius:50%;box-shadow:0 0 0 1.5px rgba(255,255,255,.35);transform:scale(.2);opacity:.25;transition:transform .5s cubic-bezier(.2,1.6,.4,1),opacity .3s ease,box-shadow .5s ease}
#pmo-apply .ap-chip.on{transform:none;opacity:1;box-shadow:0 0 0 1.5px rgba(255,255,255,.5),0 0 14px var(--c)}
#pmo-apply .ap-flash{position:absolute;left:50%;top:50%;width:40vmax;height:40vmax;margin:-20vmax 0 0 -20vmax;border-radius:50%;pointer-events:none;opacity:0;
  background:radial-gradient(circle,#fff 0,color-mix(in srgb,var(--ap-a2) 70%,#fff) 18%,color-mix(in srgb,var(--ap-l) 45%,transparent) 42%,transparent 68%)}
#pmo-apply .ap-rim{position:absolute;left:50%;top:50%;width:200px;height:200px;margin:-100px 0 0 -100px;border-radius:50%;pointer-events:none;opacity:0;
  border:3px solid #fff;box-shadow:0 0 30px 8px var(--ap-a),0 0 90px 24px color-mix(in srgb,var(--ap-l) 60%,transparent),inset 0 0 30px 6px var(--ap-a);will-change:transform,opacity}
#pmo-apply .ap-entry{position:fixed;left:var(--ap-x);top:var(--ap-y);width:0;height:0;pointer-events:none}
#pmo-apply .ap-entry::before{content:"";position:absolute;left:-60px;top:-60px;width:120px;height:120px;border-radius:50%;border:2px solid #fff;
  box-shadow:0 0 30px 6px var(--ap-a),inset 0 0 20px 4px var(--ap-l);opacity:0;animation:apEntry .95s cubic-bezier(.7,0,.18,1) both}
@keyframes apEntry{0%{transform:scale(0);opacity:1}100%{transform:scale(var(--ap-rimscale));opacity:0}}
#pmo-apply.resumed .ap-entry{display:none}
@media (max-width:560px){#pmo-apply .ap-kick{font-size:10px;letter-spacing:.24em}#pmo-apply .ap-prog{gap:10px}#pmo-apply .ap-pct{font-size:17px;min-width:48px}#pmo-apply .ap-step{font-size:11.5px}}
@media (prefers-reduced-motion: reduce){
  #pmo-apply{clip-path:none;opacity:0;transition:opacity .35s ease}#pmo-apply.in,#pmo-apply.now{opacity:1}#pmo-apply.out{opacity:0}
  #pmo-apply *,#pmo-apply *::before,#pmo-apply *::after{animation:none!important}
  #pmo-apply .ap-tun,#pmo-apply .ap-entry{display:none}
}
`;

function readState() {
  try { const s = JSON.parse(sessionStorage.getItem(STATE) || "null"); return s && Date.now() - s.at < MAX_AGE ? s : null; } catch { return null; }
}
export function applyPending(key) { const s = readState(); return !!s && (s.key || null) === (key || null); }

// The warp-speed star field. One canvas, stars batched by colour and depth (12 paths a frame).
function starfield(canvas, colours, small) {
  const ctx = canvas.getContext("2d", { alpha: true });
  const N = small ? 140 : 260, dpr = 1;   // streaks need no retina sharpness; keeps the canvas cheap
  let w = 0, h = 0, f = 1;
  const size = () => {
    w = canvas.clientWidth || innerWidth; h = canvas.clientHeight || innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); f = Math.max(w, h) * 0.55;
  };
  size();
  const stars = Array.from({ length: N }, (_, i) => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: 0.05 + Math.random() * 0.95, c: i % colours.length }));
  const BANDS = 4;
  return {
    size,
    draw(speed) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      const cx = w / 2, cy = h / 2, trail = Math.min(0.5, 0.02 + speed * 9);
      const paths = colours.map(() => Array.from({ length: BANDS }, () => new Path2D()));
      for (const s of stars) {
        s.z -= speed;
        if (s.z <= 0.03) { s.z = 1; s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; }
        const x = cx + (s.x / s.z) * f, y = cy + (s.y / s.z) * f;
        if (x < -80 || x > w + 80 || y < -80 || y > h + 80) { s.z = 1; continue; }
        const z2 = Math.min(1.05, s.z + trail), x2 = cx + (s.x / z2) * f, y2 = cy + (s.y / z2) * f;
        const b = Math.min(BANDS - 1, Math.floor((1 - s.z) * BANDS));
        const p = paths[s.c][b]; p.moveTo(x2, y2); p.lineTo(x + 0.01, y);
      }
      colours.forEach((col, ci) => {
        ctx.strokeStyle = col;
        for (let b = 0; b < BANDS; b++) {
          ctx.globalAlpha = 0.18 + b * 0.27;
          ctx.lineWidth = Math.min(4, 0.6 + b * 0.7 + speed * 22);
          ctx.stroke(paths[ci][b]);
        }
      });
      ctx.globalAlpha = 1;
    },
  };
}

// meta: { key, name, mode, group, swatch:{side,page,hero,accent,line} }; from: resume at this percentage.
export function openApply(meta, from = 0) {
  const sw = meta.swatch || {};
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = Math.min(innerWidth, innerHeight) < 560;
  const v2 = meta.group === "2.0";
  const original = !meta.key;
  const A = sw.accent || "#E0A94A", L = sw.line || "#4A9BE0", H = sw.hero || sw.side || "#14395C";
  const darkest = [sw.page, sw.side, H].filter(Boolean).sort((a, b) => lum(a) - lum(b))[0] || "#070E1B";
  const space = mix(darkest, "#02030A", lum(darkest) > 0.03 ? 0.78 : 0.35);
  const A2 = glow(A), L2 = glow(L);
  const title = v2 ? "Version 2.0" : (meta.name || "Original");
  const kick = v2 ? "Riphah PMO Portal · Living themes" : original ? "Riphah PMO Portal" : "Applying theme";
  const sub = v2 ? `Now loading <b>${esc(meta.name)}</b>` : original ? "Returning to the <b>classic look</b>" : `A new look for the <b>PMO Portal</b>`;
  // title size: fill the width without overflowing (about 0.68em per character at this weight)
  const chars = Math.max(6, title.length);
  const size = `clamp(30px, min(${(84 / (chars * 0.72)).toFixed(2)}vw, 15vh), ${v2 ? 118 : 104}px)`;
  const resumed = from > 0;
  const pt = !resumed && lastPt && Date.now() - lastPt.t < 4000 ? lastPt : { x: innerWidth / 2, y: innerHeight / 2 };
  const full = Math.hypot(Math.max(pt.x, innerWidth - pt.x), Math.max(pt.y, innerHeight - pt.y)) + 40;

  const root = document.createElement("div");
  root.id = "pmo-apply";
  if (resumed) root.classList.add("resumed", "now");
  root.setAttribute("role", "status"); root.setAttribute("aria-live", "polite");
  root.style.cssText = `--ap-space:${space};--ap-a:${A};--ap-l:${L};--ap-h:${H};--ap-a2:${A2};--ap-l2:${L2};--ap-size:${size};` +
    `--ap-x:${Math.round(pt.x)}px;--ap-y:${Math.round(pt.y)}px;--ap-full:${Math.round(full)}px;--ap-rimscale:${(full * 2 / 120).toFixed(2)}`;
  const letters = [...title].map((c, i) => c === " " ? `<span class="ap-sp"> </span>` : `<span class="ap-ch" style="--i:${i}">${esc(c)}</span>`).join("");
  const chips = [sw.side, sw.page, sw.hero, sw.accent, sw.line].filter(Boolean);
  root.innerHTML = `<style>${CSS}</style><canvas aria-hidden="true"></canvas>
  <div class="ap-neb ap-n1"></div><div class="ap-neb ap-n2"></div><div class="ap-neb ap-n3"></div>
  <div class="ap-tun" style="animation-delay:0s"></div><div class="ap-tun" style="animation-delay:-1.2s"></div><div class="ap-tun" style="animation-delay:-2.4s"></div>
  <div class="ap-vig"></div>
  <div class="ap-stage">
    <div class="ap-kick"><i></i>${esc(kick)}</div>
    <div class="ap-titlewrap"><div class="ap-ghost" aria-hidden="true">${esc(title)}</div><div class="ap-name" aria-label="${esc(title)}">${letters}</div></div>
    <div class="ap-sub">${sub}</div>
    <div class="ap-prog"><div class="ap-line"><i class="ap-fill"></i><i class="ap-comet"></i></div><div class="ap-pct"><span>0</span><small>%</small></div></div>
    <div class="ap-step">&nbsp;</div>
    <div class="ap-chips">${chips.map((c) => `<span class="ap-chip" style="background:${c};--c:${glow(c)}"></span>`).join("")}</div>
  </div>
  <div class="ap-flash"></div><div class="ap-rim"></div><div class="ap-entry"></div>`;
  document.documentElement.appendChild(root);
  if (!resumed) requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("in")));

  const canvas = root.querySelector("canvas");
  const field = starfield(canvas, [A2, L2, "#ffffff"], small);
  const onResize = () => field.size();
  addEventListener("resize", onResize);
  const stage = root.querySelector(".ap-stage"), flash = root.querySelector(".ap-flash"), rim = root.querySelector(".ap-rim");
  const fill = root.querySelector(".ap-fill"), comet = root.querySelector(".ap-comet"), line = root.querySelector(".ap-line");
  const pctEl = root.querySelector(".ap-pct span"), stepEl = root.querySelector(".ap-step");
  const chipEls = [...root.querySelectorAll(".ap-chip")];
  let shown = from, target = from, ceiling = from, raf = 0, closed = false, lastT = performance.now(), slow = 0, odd = false;
  let speed = resumed ? 0.012 : 0.0015, speedTo = 0.006, lineW = line.clientWidth || 300;
  const paint = () => {
    fill.style.transform = `scaleX(${(shown / 100).toFixed(4)})`;
    comet.style.transform = `translateX(${(lineW * shown / 100).toFixed(1)}px)`;
    pctEl.textContent = String(Math.round(shown));
    chipEls.forEach((el, i) => el.classList.toggle("on", shown >= 8 + i * 16));
  };
  const tick = () => {
    if (target < ceiling) target = Math.min(ceiling, target + 0.12);   // keep creeping while a step is under way
    shown += (target - shown) * 0.14;
    if (Math.abs(target - shown) < 0.05) shown = target;
    if (speedTo < 0.03) speedTo = 0.005 + shown / 100 * 0.013;          // the stars quicken as the theme arrives
    speed += (speedTo - speed) * 0.05;
    paint();
    const now = performance.now(), dt = now - lastT; lastT = now;
    slow = slow * 0.9 + (dt > 34 ? 1 : 0) * 0.1;               // a slow device draws the stars every other frame
    if (!(slow > 0.5 && (odd = !odd))) field.draw(calm ? 0 : speed * (slow > 0.5 ? 2 : 1));
    raf = closed || calm ? 0 : requestAnimationFrame(tick);
  };
  setTimeout(() => { lineW = line.clientWidth || lineW; }, 50);
  paint(); field.draw(0); raf = requestAnimationFrame(tick);
  // reduced motion: no animation loop, just keep the numbers moving
  let calmTimer = calm ? setInterval(() => {
    if (target < ceiling) target = Math.min(ceiling, target + 1);
    shown = target; paint();
  }, 120) : 0;

  const end = () => { closed = true; cancelAnimationFrame(raf); clearInterval(calmTimer); removeEventListener("resize", onResize); root.remove(); };
  const api = {
    // jump to `p` now and creep on towards `upTo` while the step runs
    step(p, label, upTo = p) {
      target = Math.max(target, p); ceiling = Math.max(ceiling, upTo, target);
      if (label && stepEl.textContent !== label) { stepEl.classList.add("swap"); setTimeout(() => { stepEl.textContent = label; stepEl.classList.remove("swap"); }, 180); }
      return api;
    },
    shown: () => shown,
    // keep the state for the next page load (just before a reload)
    save() { try { sessionStorage.setItem(STATE, JSON.stringify({ key: meta.key || null, name: meta.name, mode: meta.mode, group: meta.group || null, swatch: sw, pct: Math.round(shown), at: Date.now() })); } catch {} },
    // finish at 100 %, jump to hyperspace, flash, and open an iris onto the themed portal
    finish() {
      try { sessionStorage.removeItem(STATE); } catch {}
      return new Promise((resolve) => {
        api.step(100, original ? "Welcome back" : `Welcome to ${meta.name || "the new look"}`, 100);
        const t0 = Date.now();
        const wait = () => {
          if (shown < 99.5 && Date.now() - t0 < 900) { setTimeout(wait, 40); return; }
          shown = target = ceiling = 100; paint();
          root.classList.add("done");
          if (calm) { setTimeout(() => { root.classList.add("out"); setTimeout(() => { end(); resolve(); }, 420); }, 500); return; }
          speedTo = 0.07;                                                     // hyperspace
          setTimeout(() => reveal(resolve), 440);
        };
        wait();
      });
    },
    // remove without finishing (error paths)
    close() { try { sessionStorage.removeItem(STATE); } catch {} end(); },
  };

  function reveal(resolve) {
    const W = innerWidth, Hh = innerHeight, R = Math.hypot(W, Hh) / 2 + 120;
    const t0 = performance.now(), DUR = 1050;
    root.classList.add("now");          // drop the entry clip
    const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const frame = () => {
      const t = Math.min(1, (performance.now() - t0) / DUR);
      // the flash blooms first, then the iris opens through it
      const fl = t < 0.22 ? t / 0.22 : Math.max(0, 1 - (t - 0.22) / 0.4);
      flash.style.opacity = (fl * 0.95).toFixed(3);
      flash.style.transform = `scale(${(0.4 + t * 2.4).toFixed(3)})`;
      const st = Math.min(1, t / 0.45);
      stage.style.transform = `scale(${(1 + st * st * 2.2).toFixed(3)})`;
      stage.style.opacity = String(Math.max(0, 1 - st * 1.15).toFixed(3));
      const it = Math.max(0, (t - 0.16) / 0.84), r = ease(it) * R;
      const m = `radial-gradient(circle at 50% 50%, transparent ${r.toFixed(1)}px, rgba(0,0,0,.55) ${(r + 26).toFixed(1)}px, #000 ${(r + 70).toFixed(1)}px)`;
      root.style.webkitMaskImage = m; root.style.maskImage = m;
      rim.style.opacity = it > 0 ? String(Math.min(1, it * 6) * (1 - Math.max(0, (it - 0.6) / 0.4))) : "0";
      rim.style.transform = `scale(${Math.max(0.01, (2 * r + 20) / 200).toFixed(3)})`;
      if (t < 1) requestAnimationFrame(frame);
      else { end(); resolve(); }
    };
    requestAnimationFrame(frame);
  }
  return api;
}

// On a page load that follows chooseTheme(): reopen the screen where it left off. Returns null when there is none.
export function resumeApply(key) {
  const s = readState();
  if (!s || (s.key || null) !== (key || null)) { try { sessionStorage.removeItem(STATE); } catch {} return null; }
  return openApply(s, Math.max(1, Math.min(95, s.pct || 1)));
}

// Resolves once the portal has drawn its frame (sidebar or phone tab bar), or after `max` ms.
export function portalDrawn(max = 5000) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const look = () => {
      if (document.querySelector("[data-sidebar], #pmo-bottom-tabs, [data-login]") || Date.now() - t0 > max) resolve();
      else setTimeout(look, 60);
    };
    look();
  });
}
