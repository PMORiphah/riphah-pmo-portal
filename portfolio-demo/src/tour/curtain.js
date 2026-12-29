// Portfolio demo: the calm moment between two people. A step that runs as another role reloads the page; this screen, in the
// colours of the look in use, covers the page before it goes and is painted again before the next one is ready, so nothing flashes.
// It is one piece of plain markup, kept in the tab: index.html can put it back before the page's own script has even been read.
const ID = "demo-curtain", KEY = "cpp-demo-curtain", OLD = 15000;
const safe = (f, d = null) => { try { return f(); } catch { return d; } };
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// The real time, also where the demo's own clock stands on its invented day: boot.js reads it before that clock is set.
const now = () => performance.timeOrigin + performance.now();
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Every movement starts at --d, which is negative on the page after the reload: it goes on where it was.
const CSS = `#${ID}{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;overflow:hidden;background:var(--pg);color:var(--tx);font-family:Inter,"Segoe UI",Arial,sans-serif;-webkit-font-smoothing:antialiased;transition:opacity .42s ease}
#${ID} i{position:absolute;left:50%;top:50%;width:1300px;height:900px;margin:-520px 0 0 -650px;background:radial-gradient(closest-side,color-mix(in srgb,var(--a) 20%,transparent),color-mix(in srgb,var(--b) 10%,transparent) 52%,transparent);animation:dcPool 9s ease-in-out var(--d,0ms) infinite alternate}
@keyframes dcPool{from{transform:translate3d(-9%,2%,0)}to{transform:translate3d(9%,-3%,0)}}
#${ID} div{position:relative;display:grid;justify-items:center;text-align:center;padding:24px}
#${ID} svg{width:148px;height:148px;margin-bottom:22px}
#${ID} .r{fill:none;stroke-width:2.5;stroke:var(--a);stroke-linecap:round;stroke-dasharray:100;stroke-dashoffset:100;transform:rotate(-90deg);transform-origin:74px 74px;animation:dcRing 2.6s cubic-bezier(.3,.1,.2,1) var(--d,0ms) forwards}
@keyframes dcRing{to{stroke-dashoffset:0}}
#${ID} small{font-size:15px;font-weight:550;color:var(--m)}
#${ID} b{margin:7px 0 6px;font-size:34px;line-height:1.15;font-weight:640;letter-spacing:-.018em}
#${ID} span{font-size:16px;font-weight:550;color:var(--g)}
@media (prefers-reduced-motion:reduce){#${ID} i{animation:none}#${ID} .r{animation:none;stroke-dashoffset:0}}`;

function build({ kick, name, line, mark, tone, T }) {
  const vars = `--pg:${T.page};--tx:${T.text};--m:${T.muted};--g:${T.goldText || T.gold};--a:${T.gold};--b:${T.blueBright}`;
  return `<section id="${ID}" role="status" style="${vars}"><style>${CSS}</style><i></i><div>` +
    `<svg viewBox="0 0 148 148" aria-hidden="true"><circle cx="74" cy="74" r="70" fill="none" stroke="${T.border}" stroke-width="2.5"/><circle class="r" cx="74" cy="74" r="70" pathLength="100"/>` +
    `<circle cx="74" cy="74" r="58" fill="${tone}"/><text x="74" y="75" text-anchor="middle" dominant-baseline="central" font-size="42" font-weight="640" letter-spacing="-.5" fill="#fff">${esc(mark)}</text></svg>` +
    `<small>${esc(kick)}</small><b>${esc(name)}</b><span>${esc(line)}</span></div></section>`;
}

const kept = () => { const c = safe(() => JSON.parse(sessionStorage.getItem(KEY) || "null")); return c && now() - c.at < OLD ? c : null; };
const here = () => document.getElementById(ID);

/** Covers the page. Resolves when nothing of it can be seen any more. */
export async function raise(o) {
  const c = { at: now(), html: build(o) };
  safe(() => sessionStorage.setItem(KEY, JSON.stringify(c)));
  here()?.remove();
  document.body.insertAdjacentHTML("afterbegin", c.html);
  const el = here();
  if (!calm()) await el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out" }).finished.catch(() => {});
  await new Promise((r) => setTimeout(r, calm() ? 500 : 420));      // long enough to be read
}
/** On the page after the reload: puts the screen back at once, where it was. True while it covers the page. */
export function hold() {
  const c = kept();
  if (!c) { safe(() => sessionStorage.removeItem(KEY)); return !!here(); }
  if (!here()) document.body.insertAdjacentHTML("afterbegin", c.html);
  here().style.setProperty("--d", `${c.at - now()}ms`);
  setTimeout(lower, OLD);                                            // never longer than this, whatever happens
  return true;
}
/** Opens the page. */
export function lower() {
  safe(() => sessionStorage.removeItem(KEY));
  const el = here();
  if (!el || el.dataset.going) return;
  el.dataset.going = "1"; el.style.pointerEvents = "none"; el.style.opacity = "0";
  setTimeout(() => el.remove(), 460);
}
