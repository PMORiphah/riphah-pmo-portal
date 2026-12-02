// "Applying theme" screen (2 Dec 2026, PMO: "when someone picks a theme they should see a progress type animation of
// applying theme"). Plain DOM, no React, so it can appear before the app starts and carry on across the reload that
// applies a theme: chooseTheme() opens it and saves its state in sessionStorage; themeBoot.js resumes it on the next
// load and closes it once the themed portal is on screen.
const STATE = "pmo-theme-applying";
const MAX_AGE = 20000;   // a saved state older than this is ignored (the reload never happened or took too long)

const lum = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return 0;
  const n = parseInt(m[1], 16), ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
};
const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const CSS = `
#pmo-apply{position:fixed;inset:0;z-index:2147483646;display:flex;align-items:center;justify-content:center;overflow:hidden;
  background:var(--ap-page);color:var(--ap-ink);font:15px/1.5 Inter,'Segoe UI',system-ui,-apple-system,Arial,sans-serif;
  opacity:0;transition:opacity .32s ease}
#pmo-apply.in{opacity:1}
#pmo-apply.out{opacity:0;transition:opacity .45s ease .08s}
#pmo-apply .ap-glow{position:absolute;width:90vmax;height:90vmax;border-radius:50%;filter:blur(40px);opacity:.55;pointer-events:none}
#pmo-apply .ap-g1{left:-30vmax;top:-40vmax;background:radial-gradient(circle,var(--ap-accent) 0,transparent 62%);animation:apDrift1 9s ease-in-out infinite alternate}
#pmo-apply .ap-g2{right:-35vmax;bottom:-45vmax;background:radial-gradient(circle,var(--ap-line) 0,transparent 62%);animation:apDrift2 11s ease-in-out infinite alternate}
#pmo-apply .ap-g3{left:20vw;top:30vh;width:60vmax;height:60vmax;background:radial-gradient(circle,var(--ap-hero) 0,transparent 65%);opacity:.5;animation:apDrift1 13s ease-in-out infinite alternate-reverse}
@keyframes apDrift1{to{transform:translate(8vmax,6vmax) scale(1.08)}}
@keyframes apDrift2{to{transform:translate(-7vmax,-5vmax) scale(1.1)}}
#pmo-apply .ap-box{position:relative;display:flex;flex-direction:column;align-items:center;gap:14px;padding:24px;text-align:center;
  transform:translateY(8px) scale(.98);transition:transform .5s cubic-bezier(.2,.8,.2,1)}
#pmo-apply.in .ap-box{transform:none}
#pmo-apply.out .ap-box{transform:scale(1.04)}
#pmo-apply .ap-kicker{font-size:11.5px;letter-spacing:.18em;text-transform:uppercase;font-weight:600;opacity:.78}
#pmo-apply .ap-name{font-size:clamp(26px,4.4vw,38px);font-weight:650;letter-spacing:-.01em;line-height:1.15;margin-top:-6px}
#pmo-apply .ap-row{display:flex;align-items:center;gap:26px;margin:6px 0 2px}
@media (max-width:520px){#pmo-apply .ap-row{flex-direction:column;gap:18px}}
#pmo-apply .ap-ring{position:relative;width:132px;height:132px;flex-shrink:0}
#pmo-apply .ap-ring svg{position:absolute;inset:0;transform:rotate(-90deg)}
#pmo-apply .ap-track{fill:none;stroke:var(--ap-ink);stroke-opacity:.14;stroke-width:7}
#pmo-apply .ap-arc{fill:none;stroke:url(#ap-grad);stroke-width:7;stroke-linecap:round}
#pmo-apply .ap-ring::before{content:"";position:absolute;inset:8px;border-radius:50%;background:radial-gradient(circle,transparent 52%,color-mix(in srgb,var(--ap-accent) 30%,transparent) 66%,transparent 74%);opacity:.8}
#pmo-apply .ap-orbit{position:absolute;inset:-10px;border-radius:50%;border:1px dashed var(--ap-ink);opacity:.16;animation:apSpin 14s linear infinite}
@keyframes apSpin{to{transform:rotate(360deg)}}
#pmo-apply .ap-pct{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:650;font-variant-numeric:tabular-nums}
#pmo-apply .ap-pct small{font-size:14px;font-weight:600;opacity:.7;margin-left:2px;margin-top:6px}
#pmo-apply .ap-check{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0;transform:scale(.6);transition:opacity .25s ease,transform .35s cubic-bezier(.2,1.6,.4,1)}
#pmo-apply.done .ap-check{opacity:1;transform:none}
#pmo-apply.done .ap-pct{opacity:0;transition:opacity .2s ease}
#pmo-apply .ap-mock{width:216px;height:132px;border-radius:12px;overflow:hidden;box-shadow:0 0 0 1px var(--ap-ring),0 22px 50px -22px rgba(0,0,0,.6);background:color-mix(in srgb,var(--ap-ink) 6%,transparent)}
#pmo-apply .ap-mock svg{display:block}
#pmo-apply .ap-part{opacity:0;transform:translateY(5px);transform-box:fill-box;transition:opacity .45s ease,transform .55s cubic-bezier(.2,1.2,.4,1)}
#pmo-apply .ap-part.on{opacity:1;transform:none}
#pmo-apply .ap-chips{display:flex;gap:8px}
#pmo-apply .ap-chip{width:14px;height:14px;border-radius:50%;box-shadow:0 0 0 1.5px var(--ap-ring);transform:scale(0);opacity:0;transition:transform .45s cubic-bezier(.2,1.5,.4,1),opacity .3s ease}
#pmo-apply .ap-chip.on{transform:none;opacity:1}
#pmo-apply .ap-step{min-height:22px;font-size:14px;opacity:.85;transition:opacity .2s ease}
#pmo-apply .ap-bar{width:min(280px,70vw);height:3px;border-radius:3px;background:color-mix(in srgb,var(--ap-ink) 14%,transparent);overflow:hidden;position:relative}
#pmo-apply .ap-bar i{position:absolute;inset:0;width:40%;background:linear-gradient(90deg,transparent,var(--ap-accent),transparent);animation:apSweep 1.3s ease-in-out infinite}
@keyframes apSweep{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
@media (prefers-reduced-motion: reduce){#pmo-apply .ap-glow,#pmo-apply .ap-orbit,#pmo-apply .ap-bar i{animation:none}#pmo-apply .ap-bar i{display:none}}
`;

function readState() {
  try { const s = JSON.parse(sessionStorage.getItem(STATE) || "null"); return s && Date.now() - s.at < MAX_AGE ? s : null; } catch { return null; }
}
export function applyPending(key) { const s = readState(); return !!s && (s.key || null) === (key || null); }

// meta: { key, name, mode, swatch:{side,page,hero,accent,line} }; from: resume at this percentage.
export function openApply(meta, from = 0) {
  const sw = meta.swatch || {};
  const dark = lum(sw.page) < 0.22;
  const ink = dark ? "#FFFFFF" : "#111827";
  const root = document.createElement("div");
  root.id = "pmo-apply";
  root.setAttribute("role", "status"); root.setAttribute("aria-live", "polite");
  root.style.cssText = `--ap-page:${sw.page || "#070E1B"};--ap-ink:${ink};--ap-accent:${sw.accent || "#E0A94A"};--ap-line:${sw.line || "#4A9BE0"};--ap-hero:${sw.hero || sw.side || "#14395C"};--ap-ring:${dark ? "rgba(255,255,255,.22)" : "rgba(0,0,0,.12)"}`;
  const R = 56, C = 2 * Math.PI * R;
  const chips = [sw.side, sw.page, sw.hero, sw.accent, sw.line].filter(Boolean);
  const A = sw.accent || "#E0A94A", L = sw.line || "#4A9BE0", P = sw.page || "#070E1B", S = sw.side || "#0D2440", H = sw.hero || S;
  const tx = dark ? "#FFFFFF" : "#111827";
  // a small portal that paints itself in the theme as the percentage rises (data-at = percentage it appears at)
  const mock = `<svg width="216" height="132" viewBox="0 0 216 132" aria-hidden="true">
    <rect class="ap-part" data-at="6" width="216" height="132" fill="${P}"/>
    <g class="ap-part" data-at="16"><rect width="50" height="132" fill="${S}"/><rect x="10" y="12" width="26" height="4" rx="2" fill="#fff" opacity=".6"/>
      <rect x="6" y="28" width="38" height="11" rx="3" fill="${A}" opacity=".3"/><rect x="6" y="28" width="2.5" height="11" fill="${A}"/>
      <rect x="10" y="48" width="26" height="3" rx="1.5" fill="#fff" opacity=".35"/><rect x="10" y="58" width="20" height="3" rx="1.5" fill="#fff" opacity=".35"/><rect x="10" y="68" width="24" height="3" rx="1.5" fill="#fff" opacity=".35"/></g>
    <g class="ap-part" data-at="32"><rect x="60" y="10" width="146" height="46" rx="7" fill="${H}" stroke="${L}" stroke-opacity=".45"/>
      <rect x="70" y="20" width="46" height="5" rx="2.5" fill="${L}" opacity=".9"/><rect x="70" y="32" width="30" height="9" rx="2" fill="${A}"/>
      <path d="M128 46 C146 30 160 40 172 26 S196 22 200 18" fill="none" stroke="${A}" stroke-width="2" stroke-linecap="round" opacity=".85"/></g>
    <g class="ap-part" data-at="48"><rect x="60" y="66" width="44" height="56" rx="6" fill="${L}" opacity=".16"/><rect x="66" y="74" width="22" height="3" rx="1.5" fill="${tx}" opacity=".45"/><rect x="66" y="84" width="30" height="7" rx="2" fill="${L}"/></g>
    <g class="ap-part" data-at="62"><rect x="111" y="66" width="44" height="56" rx="6" fill="${L}" opacity=".16"/><rect x="117" y="74" width="22" height="3" rx="1.5" fill="${tx}" opacity=".45"/><rect x="117" y="84" width="26" height="7" rx="2" fill="${A}"/></g>
    <g class="ap-part" data-at="76"><rect x="162" y="66" width="44" height="56" rx="6" fill="${A}" opacity=".22"/><rect x="168" y="74" width="22" height="3" rx="1.5" fill="${tx}" opacity=".45"/><rect x="168" y="84" width="32" height="7" rx="2" fill="${tx}" opacity=".8"/></g>
    <rect class="ap-part" data-at="90" x="60" y="10" width="146" height="46" rx="7" fill="none" stroke="${A}" stroke-width="1.5" opacity=".9"/>
  </svg>`;
  root.innerHTML = `<style>${CSS}</style><div class="ap-glow ap-g1"></div><div class="ap-glow ap-g2"></div><div class="ap-glow ap-g3"></div>
  <div class="ap-box"><div class="ap-kicker">Applying theme</div><div class="ap-name">${esc(meta.name || "Original")}</div>
  <div class="ap-row"><div class="ap-mock">${mock}</div><div class="ap-ring"><div class="ap-orbit"></div><svg viewBox="0 0 132 132" aria-hidden="true"><defs><linearGradient id="ap-grad" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="${sw.accent || "#E0A94A"}"/><stop offset="1" stop-color="${sw.line || "#4A9BE0"}"/></linearGradient></defs>
  <circle class="ap-track" cx="66" cy="66" r="${R}"/><circle class="ap-arc" cx="66" cy="66" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>
  <div class="ap-pct"><span>0</span><small>%</small></div>
  <div class="ap-check"><svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div></div></div>
  <div class="ap-chips">${chips.map((c) => `<span class="ap-chip" style="background:${c}"></span>`).join("")}</div>
  <div class="ap-step">&nbsp;</div><div class="ap-bar"><i></i></div></div>`;
  document.documentElement.appendChild(root);
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("in")));

  const arc = root.querySelector(".ap-arc"), pctEl = root.querySelector(".ap-pct span"), stepEl = root.querySelector(".ap-step");
  const chipEls = [...root.querySelectorAll(".ap-chip")];
  const parts = [...root.querySelectorAll(".ap-part")].map((el) => [el, +el.getAttribute("data-at")]);
  let shown = from, target = from, ceiling = from, raf = 0, closed = false;
  const paint = () => {
    arc.setAttribute("stroke-dashoffset", String(C * (1 - shown / 100)));
    pctEl.textContent = String(Math.round(shown));
    chipEls.forEach((el, i) => el.classList.toggle("on", shown >= 8 + i * 16));
    parts.forEach(([el, at]) => el.classList.toggle("on", shown >= at));
  };
  const tick = () => {
    if (target < ceiling) target = Math.min(ceiling, target + 0.12);   // keep creeping while a step is under way
    shown += (target - shown) * 0.14;
    if (Math.abs(target - shown) < 0.05) shown = target;
    paint();
    raf = closed ? 0 : requestAnimationFrame(tick);
  };
  paint(); raf = requestAnimationFrame(tick);

  const api = {
    // jump to `p` now and creep on towards `upTo` while the step runs
    step(p, label, upTo = p) {
      target = Math.max(target, p); ceiling = Math.max(ceiling, upTo, target);
      if (label && stepEl.textContent !== label) { stepEl.style.opacity = "0"; setTimeout(() => { stepEl.textContent = label; stepEl.style.opacity = ""; }, 160); }
      return api;
    },
    shown: () => shown,
    // keep the state for the next page load (just before a reload)
    save() { try { sessionStorage.setItem(STATE, JSON.stringify({ key: meta.key || null, name: meta.name, mode: meta.mode, swatch: sw, pct: Math.round(shown), at: Date.now() })); } catch {} },
    // finish at 100 %, show the tick, fade out and remove
    finish() {
      try { sessionStorage.removeItem(STATE); } catch {}
      return new Promise((resolve) => {
        api.step(100, "Ready", 100);
        const wait = () => {
          if (shown < 99.5) { setTimeout(wait, 40); return; }
          root.classList.add("done");
          setTimeout(() => { root.classList.add("out"); setTimeout(() => { closed = true; cancelAnimationFrame(raf); root.remove(); resolve(); }, 560); }, 420);
        };
        wait();
      });
    },
    // remove without finishing (error paths)
    close() { closed = true; cancelAnimationFrame(raf); try { sessionStorage.removeItem(STATE); } catch {} root.remove(); },
  };
  return api;
}

// On a page load that follows chooseTheme(): reopen the screen where it left off. Returns null when there is none.
export function resumeApply(key) {
  const s = readState();
  if (!s || (s.key || null) !== (key || null)) { try { sessionStorage.removeItem(STATE); } catch {} return null; }
  return openApply(s, Math.max(0, Math.min(95, s.pct || 0)));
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
