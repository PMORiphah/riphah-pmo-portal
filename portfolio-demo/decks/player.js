// Sample presentations: the player. It runs in the page and draws into the document of the viewer's frame. The line of light
// morphs from slide to slide; everything else comes in quietly after it. Keys, click, swipe, overview, reduced motion.
import { tones, toPath, even, alpha, esc, SERIF, SANS, NUM, MONO, pen } from "./kit.js";

const ICON = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const N = 520;                                     // points of the line while it changes shape
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** The size a slide is drawn in: 1600 x 900, or upright on a phone. */
export function sheet(w = 1600, h = 900) {
  if (w / h < 0.82) { const H = Math.round(Math.max(1500, Math.min(2050, (900 * h) / w))); return { port: true, W: 900, H, M: 66, top: 120, foot: H - 190 }; }
  return { port: false, W: 1600, H: 900, M: 112, top: 104, foot: 780 };
}

export function build(deck, i, D, L) {
  const S = deck.slides[i], t = tones(D.colors)[S.tone || deck.tone]; let p = pen(L, t), r;
  try { r = S.draw(p, L, t, D) || {}; } catch {   // the visitor removed what this slide was about
    p = pen(L, t); r = {}; const e = p.title(S.name, { y: L.H * 0.36 }); p.next(2); p.body(L.M, e + 46, "The data behind this slide was removed. “Reset demo” brings it back.", { w: 760 }); r.line = [[-20, L.H * 0.78], [L.W + 20, L.H * 0.78]];
  }
  return { t, line: r.line || [[0, L.H / 2], [L.W, L.H / 2]], area: r.area ?? null, photo: r.photo || null, svg: p.svg, low: p.lowSvg, hide: !!r.hide, title: S.name, over: r.over || "", quiet: !!r.quiet };
}
/** The deck with only the slides that the data can fill: a visitor may delete a project, or bring a list without risks or dates. */
export function ready(deck, D) {
  const L = sheet(), T = tones(D.colors), keep = [];
  deck.slides.forEach((s, i) => { try { const p = pen(L, T[s.tone || deck.tone]), r = s.draw(p, L, T[s.tone || deck.tone], D) || {}; if (!/\bNaN\b|\bInfinity\b|\bundefined\b/.test((p.svg + p.lowSvg).replace(/href="[^"]*"/g, "")) && (r.line || []).every((q) => Number.isFinite(q[0]) && Number.isFinite(q[1]))) keep.push(i); } catch { /* left out */ } });
  const cards = deck.cards.map((i) => keep.indexOf(i)).filter((i) => i >= 0); for (let i = 0; cards.length < 4 && i < keep.length; i++) if (!cards.includes(i)) cards.push(i);
  return { ...deck, slides: keep.map((i) => deck.slides[i]), cards };
}
const strokes = (d, t) => `<path d="${d}" fill="none" stroke="${t.line}" stroke-opacity=".07" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${d}" fill="none" stroke="${t.line}" stroke-opacity=".14" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${d}" fill="none" stroke="${t.line}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
let uid = 0;
/** One finished slide as a picture that needs nothing else: for the cards, the overview and the print. */
export function still(deck, i, D, L = sheet(), foot = false) {
  const b = build(deck, i, D, L), id = "dk" + ++uid, a = b.line, last = a.at(-1), first = a[0];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.W} ${L.H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(b.title)}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b.t.line}" stop-opacity=".26"/><stop offset="1" stop-color="${b.t.line}" stop-opacity="0"/></linearGradient></defs>
    <rect width="${L.W}" height="${L.H}" fill="${b.t.bg}"/>${b.photo ? `<image href="${b.photo}" width="${L.W}" height="${L.H}" preserveAspectRatio="xMidYMin slice"/>${shade(L, b.t)}` : ""}
    ${b.area != null ? `<path d="${toPath(a)}L${last[0]} ${b.area}L${first[0]} ${b.area}Z" fill="url(#${id})"/>` : ""}${b.low}${b.hide ? "" : strokes(toPath(a), b.t)}${b.svg}
    ${foot ? `<text x="${L.M}" y="${L.H - 40}" font-family="${SANS}" font-size="15" fill="${b.t.mut}">${esc(D.org)} · ${esc(deck.title)}</text><text x="${L.W - L.M}" y="${L.H - 40}" text-anchor="end" font-family="${NUM}" font-size="15" fill="${b.t.mut}">${i + 1} / ${deck.slides.length}</text>` : ""}</svg>`;
}
// Over a photo: dark where the words stand, open where the picture speaks.
const FADE = { land: [[0,0.97],[0.16,0.965],[0.3,0.94],[0.42,0.86],[0.52,0.74],[0.62,0.56],[0.72,0.36],[0.82,0.19],[0.92,0.09],[1,0.05]], port: [[0,0.97],[0.2,0.965],[0.36,0.94],[0.48,0.85],[0.56,0.72],[0.65,0.54],[0.74,0.34],[0.83,0.18],[0.92,0.08],[1,0.04]] };
const shade = (L, t) => { const id = "sh" + ++uid; return `<defs><linearGradient id="${id}" x1="0" y1="${L.port ? 1 : 0}" x2="${L.port ? 0 : 1}" y2="0">${FADE[L.port ? "port" : "land"].map(([o, a]) => `<stop offset="${o}" stop-color="${t.bg}" stop-opacity="${a}"/>`).join("")}</linearGradient></defs><rect width="${L.W}" height="${L.H}" fill="url(#${id})"/>`; };
const fadeCss = (dir, a) => `linear-gradient(${dir},${a.map(([o, v]) => `color-mix(in srgb,var(--bg) ${Math.round(v * 100)}%,transparent) ${o * 100}%`).join(",")})`;

export const FONTS = [`400 70px ${SERIF}`, `400 24px ${SANS}`, `600 24px ${SANS}`, `500 92px ${NUM}`, `500 15px ${MONO}`];
export const fontsReady = (doc) => Promise.race([Promise.all(FONTS.map((x) => doc.fonts.load(x).catch(() => 0))), new Promise((ok) => setTimeout(ok, 2500))]);

export const CSS = `
html,body{margin:0;height:100%;overflow:hidden;background:#0a1827;-webkit-text-size-adjust:100%}
body{font-family:${SANS};color:var(--ink);background:var(--bg);transition:background-color .9s ease,color .6s ease;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;touch-action:pan-y}
#glow{position:fixed;left:0;top:0;width:120vmax;height:120vmax;margin:-60vmax 0 0 -60vmax;border-radius:50%;background:radial-gradient(closest-side,var(--glow),transparent);opacity:.9;transition:transform 1.4s cubic-bezier(.4,.1,.2,1);pointer-events:none}
#ph{position:fixed;inset:0;opacity:0;transition:opacity .9s ease;background-size:cover;background-position:center top}
#ph::after{content:"";position:absolute;inset:0;background:${fadeCss("90deg", FADE.land)}}
.port #ph::after{background:${fadeCss("0deg", FADE.port)}}
#st{position:fixed;inset:0;width:100%;height:100%}
#st .ln{transition:stroke .9s ease}
.in{opacity:0;transform:translateY(18px)}
#ov .in{opacity:1;transform:none}
.live.on .in{opacity:1;transform:none;transition:opacity .7s ease,transform .95s cubic-bezier(.2,.75,.2,1);transition-delay:calc(330ms + var(--i)*80ms)}
.live.off .in,.live.off{opacity:0!important;transition:opacity .26s ease!important;transition-delay:0s!important}
#bar{position:fixed;left:0;right:0;bottom:0;height:calc(46px + env(safe-area-inset-bottom,0px));padding:0 18px env(safe-area-inset-bottom,0px);display:flex;align-items:center;gap:14px;font-size:12px;color:var(--mut);transition:color .6s}
#bar .who{flex:1 1 0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bar .seg{display:flex;gap:5px;flex:0 1 420px;min-width:0}
#bar .seg button{flex:1 1 0;min-width:3px;height:30px;padding:0;border:0;background:none;cursor:pointer;position:relative}
#bar .seg button::before{content:"";position:absolute;left:0;right:0;top:14px;height:2px;border-radius:2px;background:var(--hair);transition:background .4s,height .2s,top .2s}
#bar .seg button.did::before{background:var(--line)}
#bar .seg button:hover::before{height:4px;top:13px}
#bar .act{flex:1 1 0;display:flex;justify-content:flex-end;align-items:center;gap:2px}
#bar .act button{min-width:34px;height:34px;padding:0 6px;border:0;border-radius:9px;background:none;color:inherit;font:600 12px ${SANS};cursor:pointer;display:grid;place-items:center}
#bar .act button svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
#bar .act button:active{background:var(--faint)}
@media (hover:hover){#bar .act button:hover{background:var(--faint);color:var(--ink)}}
#bar .act span{font:500 12.5px ${NUM};min-width:48px;text-align:center;font-variant-numeric:tabular-nums}
#bar button:focus-visible,#ov button:focus-visible{outline:2px solid var(--line);outline-offset:1px}
#ov{position:fixed;inset:0;overflow:auto;background:var(--bg);display:none;padding:26px 26px 70px;box-sizing:border-box;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:18px;align-content:start}
#ov.show{display:grid}
#ov button{border:0;padding:0;background:none;text-align:left;cursor:pointer;color:var(--mut);font:500 12px ${SANS}}
#ov button>div{aspect-ratio:16/9;border-radius:10px;overflow:hidden;box-shadow:0 0 0 1px var(--hair);transition:box-shadow .2s,transform .2s}
#ov button:hover>div,#ov button.now>div{box-shadow:0 0 0 2px var(--line)}
#ov button:hover>div{transform:translateY(-3px)}
#ov button span{display:block;margin-top:8px}
@media (max-width:700px){#bar .who{display:none}#bar .seg{flex:1 1 auto}#bar .act{flex:0 0 auto}#bar .act button{min-width:44px;height:44px}#bar .act .full{display:none}#bar .seg button{height:44px}#bar .seg button::before{top:21px}#ov{grid-template-columns:1fr 1fr;padding:14px 14px 70px;gap:12px}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}.in{transform:none}#pulse{display:none}}
`;

export async function play(win, deck, D) {
  const doc = win.document, $ = (s) => doc.querySelector(s); await Promise.all([fontsReady(document), fontsReady(doc)]);
  if (!win.document?.body) return;
  const calm = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let L = sheet(win.innerWidth, win.innerHeight), at = 0, pts = null, path = null, areaY = null, busy = 0, seen = true;
  doc.body.innerHTML = `<div id="glow"></div><div id="ph"></div>
    <svg id="st" preserveAspectRatio="xMidYMid meet" aria-live="polite"><defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--line)" stop-opacity=".26"/><stop offset="1" stop-color="var(--line)" stop-opacity="0"/></linearGradient></defs>
      <path id="area" fill="url(#ar)" opacity="0" style="transition:opacity .6s"/><g id="lows"></g><g id="lines" fill="none" stroke-linecap="round" stroke-linejoin="round" style="transition:opacity .5s"><path class="ln" stroke="var(--line)" stroke-opacity=".07" stroke-width="22"/><path class="ln" stroke="var(--line)" stroke-opacity=".14" stroke-width="10"/><path class="ln" stroke="var(--line)" stroke-width="3.4"/></g>
      <g id="pulse" opacity="0" style="transition:opacity .8s"><circle r="17" fill="var(--line)" fill-opacity=".16"/><circle r="7" fill="var(--line)" fill-opacity=".45"/><circle r="3.6" fill="#fff"/></g><g id="marks"></g></svg>
    <div id="ov" role="dialog" aria-label="All slides"></div>
    <div id="bar"><div class="who">${esc(D.org)} · ${esc(deck.title)}</div><div class="seg">${deck.slides.map((s, i) => `<button type="button" data-go="${i}" aria-label="Slide ${i + 1}: ${esc(s.name)}"></button>`).join("")}</div>
      <div class="act"><button type="button" data-act="back" aria-label="Previous slide">${ICON("M15 5l-7 7l7 7")}</button><span aria-live="off"></span><button type="button" data-act="next" aria-label="Next slide">${ICON("M9 5l7 7l-7 7")}</button><button type="button" data-act="all" aria-label="All slides" title="All slides (O)">${ICON("M4 5h7v5.5h-7zM13.5 5h6.5v5.5h-6.5zM4 13.5h7v5.5h-7zM13.5 13.5h6.5v5.5h-6.5z")}</button><button type="button" class="full" data-act="full" aria-label="Full screen" title="Full screen (F)">${ICON("M4 9v-5h5M15 4h5v5M20 15v5h-5M9 20h-5v-5")}</button></div></div>`;
  const st = $("#st"), marks = $("#marks"), lows = $("#lows"), lines = [...doc.querySelectorAll("#lines path")], area = $("#area"), pulse = $("#pulse"), body = doc.body, ov = $("#ov");
  const setLine = (p) => { const d = toPath(p); for (const l of lines) l.setAttribute("d", d); if (areaY != null) area.setAttribute("d", `${d}L${p.at(-1)[0]} ${areaY}L${p[0][0]} ${areaY}Z`); };
  const colours = (b) => { const s = body.style, t = b.t; s.setProperty("--bg", t.bg); s.setProperty("--ink", t.ink); s.setProperty("--mut", t.mut); s.setProperty("--hair", t.hair); s.setProperty("--faint", t.faint); s.setProperty("--line", t.line); s.setProperty("--glow", alpha(t.line, t.dark ? 0.13 : 0.1)); };
  const size = () => { st.setAttribute("viewBox", `0 0 ${L.W} ${L.H}`); body.classList.toggle("port", L.port); };
  function show(i, first = false) {
    at = Math.max(0, Math.min(deck.slides.length - 1, i)); const b = build(deck, at, D, L), to = even(b.line, N), from = pts || to, turn = ++busy; path = b.line;
    colours(b);
    const ph = $("#ph"); if (b.photo) ph.style.backgroundImage = `url("${b.photo}")`; ph.style.opacity = b.photo ? 1 : 0;
    const mid = to[Math.round(N * 0.62)], k = Math.min(win.innerWidth / L.W, win.innerHeight / L.H); $("#glow").style.transform = `translate(${(win.innerWidth - L.W * k) / 2 + mid[0] * k}px,${(win.innerHeight - L.H * k) / 2 + mid[1] * k}px)`;
    for (const [box, svg] of [[marks, b.svg], [lows, b.low]]) {
      for (const o of [...box.children]) { o.classList.add("off"); win.setTimeout(() => o.remove(), 280); }
      if (!svg) continue; const g = doc.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("class", "live"); g.innerHTML = svg; box.appendChild(g);
      win.requestAnimationFrame(() => win.requestAnimationFrame(() => g.classList.add("on")));
    }
    const oldY = areaY; areaY = b.area ?? oldY; area.setAttribute("opacity", b.area != null ? 1 : 0); $("#lines").style.opacity = b.hide ? 0 : 1; pulse.setAttribute("opacity", 0);
    const settle = () => { pts = to; setLine(b.line); if (!b.hide && !b.quiet && !calm) pulse.setAttribute("opacity", 1); };
    if (calm) settle();
    else if (first) {   // the line is drawn once, from left to right
      pts = to; setLine(b.line); area.setAttribute("opacity", 0); const len = lines[2].getTotalLength(); for (const l of lines) { l.style.strokeDasharray = `${len} ${len}`; l.style.strokeDashoffset = len; }
      const t0 = win.performance.now(), run = (t) => { if (turn !== busy) return clear(); const q = Math.min(1, (t - t0) / 1700), e = 1 - (1 - q) ** 3; for (const l of lines) l.style.strokeDashoffset = len * (1 - e); if (q < 1) win.requestAnimationFrame(run); else { clear(); settle(); area.setAttribute("opacity", b.area != null ? 1 : 0); } };
      const clear = () => { for (const l of lines) { l.style.strokeDasharray = ""; l.style.strokeDashoffset = ""; } }; win.requestAnimationFrame(run);
    } else {
      const t0 = win.performance.now(), y0 = oldY ?? areaY, y1 = areaY, run = (t) => { if (turn !== busy) return; const q = Math.min(1, Math.max(0, t - t0) / 1150), e = ease(q); if (y1 != null) areaY = y0 + (y1 - y0) * e; pts = from.map((a, n) => [a[0] + (to[n][0] - a[0]) * e, a[1] + (to[n][1] - a[1]) * e]); if (q < 1) { setLine(pts); win.requestAnimationFrame(run); } else settle(); };
      win.requestAnimationFrame(run);
    }
    doc.querySelectorAll(".seg button").forEach((x, n) => { x.classList.toggle("did", n <= at); x.toggleAttribute("aria-current", n === at); });
    $("#bar .act span").textContent = `${at + 1} / ${deck.slides.length}`; st.setAttribute("aria-label", b.title);
    win.dispatchEvent(new win.CustomEvent("deck-slide", { detail: at }));
  }
  const go = (d) => { const n = at + d; if (n >= 0 && n < deck.slides.length) show(n); };
  const all = (on = !ov.classList.contains("show")) => { if (on) { ov.innerHTML = deck.slides.map((s, i) => `<button type="button" data-go="${i}" class="${i === at ? "now" : ""}"><div>${still(deck, i, D)}</div><span>${i + 1} · ${esc(s.name)}</span></button>`).join(""); ov.querySelector(".now")?.focus(); } ov.classList.toggle("show", on); if (!on) ov.innerHTML = ""; };
  const full = () => { try { doc.fullscreenElement ? doc.exitFullscreen() : doc.documentElement.requestFullscreen?.()?.catch?.(() => 0); } catch { /* not offered here */ } };
  doc.addEventListener("click", (e) => {
    const b = e.target.closest?.("button"); if (b) { if (b.dataset.go) { all(false); show(+b.dataset.go); } else if (b.dataset.act === "back") go(-1); else if (b.dataset.act === "next") go(1); else if (b.dataset.act === "all") all(); else if (b.dataset.act === "full") full(); return; }
    if (ov.classList.contains("show")) return all(false); if (moved) return; go(e.clientX < win.innerWidth * 0.3 ? -1 : 1);
  });
  let x0 = 0, y0 = 0, moved = false;
  doc.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = e.clientY; moved = false; });
  doc.addEventListener("touchend", (e) => { const t = e.changedTouches[0], dx = t.clientX - x0; if (ov.classList.contains("show")) return; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(t.clientY - y0) * 1.4) { moved = true; go(dx < 0 ? 1 : -1); win.setTimeout(() => (moved = false), 400); } }, { passive: true });
  win.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key;
    if (k === "Escape") { e.preventDefault(); if (ov.classList.contains("show")) all(false); else if (!doc.fullscreenElement) win.parent.dispatchEvent(new win.parent.KeyboardEvent("keydown", { key: "Escape" })); return; }
    if (e.target.closest?.("button") && (k === " " || k === "Enter")) return;
    const f = { ArrowRight: () => go(1), PageDown: () => go(1), " ": () => go(1), ArrowDown: () => go(1), Enter: () => go(1), ArrowLeft: () => go(-1), PageUp: () => go(-1), ArrowUp: () => go(-1), Backspace: () => go(-1), Home: () => show(0), End: () => show(deck.slides.length - 1), o: () => all(), O: () => all(), g: () => all(), f: full, F: full }[k];
    if (f) { e.preventDefault(); f(); }
  });
  let wheel = 0; win.addEventListener("wheel", (e) => { if (ov.classList.contains("show") || Date.now() - wheel < 750 || Math.abs(e.deltaY) < 14) return; wheel = Date.now(); go(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  let rt = 0; win.addEventListener("resize", () => { win.clearTimeout(rt); rt = win.setTimeout(() => { L = sheet(win.innerWidth, win.innerHeight); size(); pts = null; show(at); }, 120); });
  // The small light that travels along the line; it rests while nobody can see the frame.
  let u = 0.1, last = 0; const io = new win.IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) { if (at === 0) { pts = null; show(0, true); } } }); io.observe(st);
  const beat = (t) => { win.requestAnimationFrame(beat); if (!seen || calm || !pts || pulse.getAttribute("opacity") === "0") { last = t; return; } u = (u + Math.min(60, t - last) / 11000) % 1; last = t; const a = pts[Math.min(N - 1, Math.round(u * (N - 1)))]; const edge = Math.min(1, Math.min(u, 1 - u) * 14); pulse.setAttribute("transform", `translate(${a[0].toFixed(1)} ${a[1].toFixed(1)}) scale(${edge.toFixed(2)})`); };
  size(); show(0, true); win.requestAnimationFrame(beat);
  win.__deck = { show, go, get at() { return at; }, n: deck.slides.length };
}
